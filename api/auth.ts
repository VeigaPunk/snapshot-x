import { Hono } from "hono";
import { setCookie, getCookie, deleteCookie } from "hono/cookie";
import * as cookie from "cookie";
import { Session, Paths } from "@contracts/constants";
import { Errors } from "@contracts/errors";
import { getSessionCookieOptions } from "./lib/cookies";
import {
  exchangeCodeForToken,
  fetchXMe,
  saveXToken,
  syncSnapshotFromX,
  XApiError,
} from "./lib/xapi";
import { getDb } from "./queries/connection";
import { findUserByUnionId, upsertUser } from "./queries/users";
import type { Env } from "./types";
import type { User } from "@db/schema";

// ── HMAC-SHA256 session tokens (Web Crypto) ──────────────────────────

type SessionPayload = { uid: number; unionId: string; exp: number };

const b64url = (buf: ArrayBuffer | Uint8Array) => {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

const fromB64url = (s: string) => {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
};

async function hmacKey(secret: string) {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

async function signSessionToken(
  payload: SessionPayload,
  secret: string,
): Promise<string> {
  const key = await hmacKey(secret);
  const body = b64url(new TextEncoder().encode(JSON.stringify(payload)));
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(body));
  return `${body}.${b64url(sig)}`;
}

async function verifySessionToken(
  token: string,
  secret: string,
): Promise<SessionPayload | null> {
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return null;
  const body = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  try {
    const key = await hmacKey(secret);
    const ok = await crypto.subtle.verify(
      "HMAC",
      key,
      fromB64url(sig) as BufferSource,
      new TextEncoder().encode(body),
    );
    if (!ok) return null;
    const payload = JSON.parse(new TextDecoder().decode(fromB64url(body))) as SessionPayload;
    if (!payload.uid || !payload.unionId || !payload.exp) return null;
    if (payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

function authSecret(env: Env): string {
  const secret = env.AUTH_SECRET ?? env.X_CLIENT_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is not configured");
  return secret;
}

// ── Request authentication (used by tRPC context) ────────────────────

export async function authenticateRequest(
  headers: Headers,
  env: Env,
): Promise<User | undefined> {
  const cookies = cookie.parse(headers.get("cookie") || "");
  const token = cookies[Session.cookieName];
  if (!token) return undefined;
  const claim = await verifySessionToken(token, authSecret(env));
  if (!claim) return undefined;
  const user = await findUserByUnionId(getDb(env.DB), claim.unionId);
  if (!user) throw Errors.forbidden("User not found. Please re-login.");
  return user;
}

// ── X OAuth 2.0 (PKCE) routes ────────────────────────────────────────

const OAUTH_COOKIE = "xsnap_oauth";
const OAUTH_COOKIE_MAX_AGE_S = 10 * 60; // 10 minutes
const PKCE_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~";

type OAuthCookiePayload = { state: string; verifier: string; exp: number };

function randomString(length: number): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = "";
  for (const b of bytes) out += PKCE_ALPHABET[b % PKCE_ALPHABET.length];
  return out;
}

async function pkceChallengeS256(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return b64url(digest);
}

async function signOAuthCookie(payload: OAuthCookiePayload, secret: string): Promise<string> {
  const key = await hmacKey(secret);
  const body = b64url(new TextEncoder().encode(JSON.stringify(payload)));
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(body));
  return `${body}.${b64url(sig)}`;
}

async function verifyOAuthCookie(
  token: string | undefined,
  secret: string,
): Promise<OAuthCookiePayload | null> {
  if (!token) return null;
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return null;
  const body = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  try {
    const key = await hmacKey(secret);
    const ok = await crypto.subtle.verify(
      "HMAC",
      key,
      fromB64url(sig) as BufferSource,
      new TextEncoder().encode(body),
    );
    if (!ok) return null;
    const payload = JSON.parse(new TextDecoder().decode(fromB64url(body))) as OAuthCookiePayload;
    if (!payload.state || !payload.verifier || !payload.exp) return null;
    if (payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export const authApp = new Hono<{ Bindings: Env }>();

authApp.get("/api/auth/x", async (c) => {
  const origin = new URL(c.req.url).origin;
  const callbackPath = c.env.OAUTH_CALLBACK_PATH || Paths.oauthCallback;

  const verifier = randomString(64);
  const challenge = await pkceChallengeS256(verifier);
  const state = randomString(32);

  const signed = await signOAuthCookie(
    { state, verifier, exp: Date.now() + OAUTH_COOKIE_MAX_AGE_S * 1000 },
    authSecret(c.env),
  );
  setCookie(c, OAUTH_COOKIE, signed, {
    ...getSessionCookieOptions(c.req.raw.headers),
    maxAge: OAUTH_COOKIE_MAX_AGE_S,
  });

  const url = new URL("https://twitter.com/i/oauth2/authorize");
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", c.env.X_CLIENT_ID);
  url.searchParams.set("redirect_uri", `${origin}${callbackPath}`);
  url.searchParams.set("scope", "tweet.read users.read offline.access");
  url.searchParams.set("state", state);
  url.searchParams.set("code_challenge", challenge);
  url.searchParams.set("code_challenge_method", "S256");
  return c.redirect(url.toString(), 302);
});

authApp.get(Paths.oauthCallback, async (c) => {
  const error = c.req.query("error");
  if (error) {
    return error === "access_denied"
      ? c.redirect("/", 302)
      : c.json({ error }, 400);
  }
  const code = c.req.query("code");
  const state = c.req.query("state");
  if (!code || !state) return c.json({ error: "code and state are required" }, 400);

  try {
    const origin = new URL(c.req.url).origin;
    const callbackPath = c.env.OAUTH_CALLBACK_PATH || Paths.oauthCallback;

    // Verify state + recover PKCE verifier from the signed cookie.
    const pending = await verifyOAuthCookie(getCookie(c, OAUTH_COOKIE), authSecret(c.env));
    deleteCookie(c, OAUTH_COOKIE, { path: "/" });
    if (!pending || pending.state !== state) {
      return c.json({ error: "Invalid or expired OAuth state — please try signing in again." }, 400);
    }

    // Exchange the authorization code (confidential client → Basic auth).
    const token = await exchangeCodeForToken(
      c.env,
      code,
      pending.verifier,
      `${origin}${callbackPath}`,
    );

    // Who is this?
    const me = await fetchXMe(token.access_token);

    const db = getDb(c.env.DB);
    const unionId = `x:${me.id}`;
    await upsertUser(
      db,
      {
        unionId,
        name: me.name || me.username,
        avatar: me.profile_image_url ?? undefined,
        lastSignInAt: new Date(),
      },
      c.env.OWNER_UNION_ID,
    );
    const user = await findUserByUnionId(db, unionId);
    if (!user) throw new Error("user upsert failed");

    // Persist the X token for timeline syncs / refreshes.
    await saveXToken(db, user.id, token);

    // Session cookie (30d).
    const sessionToken = await signSessionToken(
      { uid: user.id, unionId, exp: Date.now() + Session.maxAgeMs },
      authSecret(c.env),
    );
    setCookie(c, Session.cookieName, sessionToken, {
      ...getSessionCookieOptions(c.req.raw.headers),
      maxAge: Session.maxAgeMs / 1000,
    });

    // First-login: fetch the whole timeline and mint a snapshot. Failures
    // (e.g. X Free tier can't read timelines) never block the login itself.
    let syncError: string | null = null;
    try {
      const result = await syncSnapshotFromX(c.env.DB, user.id, c.env);
      if (!result.synced) syncError = result.error ?? "sync failed";
    } catch (err) {
      syncError = err instanceof XApiError ? err.message : "sync failed";
      console.error("[OAuth] first-login sync failed", err);
    }

    const target = new URL(`/u/${me.username}`, origin);
    target.searchParams.set("welcome", "1");
    if (syncError) target.searchParams.set("sync_error", "1");
    return c.redirect(target.toString(), 302);
  } catch (err) {
    console.error("[OAuth] Callback failed", err);
    const message = err instanceof XApiError ? err.message : "OAuth callback failed";
    return c.json({ error: message }, 500);
  }
});

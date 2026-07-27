import { Hono } from "hono";
import { setCookie } from "hono/cookie";
import * as cookie from "cookie";
import { Session, Paths } from "@contracts/constants";
import { Errors } from "@contracts/errors";
import { getSessionCookieOptions } from "./lib/cookies";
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
  const secret = env.AUTH_SECRET ?? env.GITHUB_CLIENT_SECRET;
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

// ── GitHub OAuth routes ──────────────────────────────────────────────

export const authApp = new Hono<{ Bindings: Env }>();

authApp.get("/api/auth/github", (c) => {
  const origin = new URL(c.req.url).origin;
  const callbackPath = c.env.OAUTH_CALLBACK_PATH || Paths.oauthCallback;
  const url = new URL("https://github.com/login/oauth/authorize");
  url.searchParams.set("client_id", c.env.GITHUB_CLIENT_ID);
  url.searchParams.set("redirect_uri", `${origin}${callbackPath}`);
  url.searchParams.set("scope", "read:user");
  return c.redirect(url.toString(), 302);
});

authApp.get(Paths.oauthCallback, async (c) => {
  const code = c.req.query("code");
  const error = c.req.query("error");
  if (error) {
    return error === "access_denied"
      ? c.redirect("/", 302)
      : c.json({ error }, 400);
  }
  if (!code) return c.json({ error: "code is required" }, 400);

  try {
    const origin = new URL(c.req.url).origin;
    const callbackPath = c.env.OAUTH_CALLBACK_PATH || Paths.oauthCallback;

    const tokenResp = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        client_id: c.env.GITHUB_CLIENT_ID,
        client_secret: c.env.GITHUB_CLIENT_SECRET ?? "",
        redirect_uri: `${origin}${callbackPath}`,
      }).toString(),
    });
    if (!tokenResp.ok) {
      throw new Error(`Token exchange failed (${tokenResp.status})`);
    }
    const tokenData = (await tokenResp.json()) as {
      access_token?: string;
      error?: string;
      error_description?: string;
    };
    if (!tokenData.access_token) {
      throw new Error(
        `Token exchange error: ${tokenData.error ?? "no access_token"} ${tokenData.error_description ?? ""}`,
      );
    }

    const userResp = await fetch("https://api.github.com/user", {
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${tokenData.access_token}`,
        "User-Agent": "xsnap-worker",
      },
    });
    if (!userResp.ok) {
      throw new Error(`GitHub user fetch failed (${userResp.status})`);
    }
    const gh = (await userResp.json()) as {
      id: number;
      login: string;
      name?: string | null;
      avatar_url?: string | null;
      email?: string | null;
    };

    const db = getDb(c.env.DB);
    const unionId = `gh:${gh.id}`;
    await upsertUser(
      db,
      {
        unionId,
        name: gh.name || gh.login,
        avatar: gh.avatar_url ?? undefined,
        email: gh.email ?? undefined,
        lastSignInAt: new Date(),
      },
      c.env.OWNER_UNION_ID,
    );
    const user = await findUserByUnionId(db, unionId);
    if (!user) throw new Error("user upsert failed");

    const token = await signSessionToken(
      { uid: user.id, unionId, exp: Date.now() + Session.maxAgeMs },
      authSecret(c.env),
    );
    setCookie(c, Session.cookieName, token, {
      ...getSessionCookieOptions(c.req.raw.headers),
      maxAge: Session.maxAgeMs / 1000,
    });
    return c.redirect("/", 302);
  } catch (err) {
    console.error("[OAuth] Callback failed", err);
    return c.json({ error: "OAuth callback failed" }, 500);
  }
});

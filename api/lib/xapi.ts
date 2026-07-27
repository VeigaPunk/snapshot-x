import { eq } from "drizzle-orm";
import * as schema from "@db/schema";
import type { XToken } from "@db/schema";
import { getDb, type Db } from "../queries/connection";
import { mintSnapshot } from "../queries/snapshots";
import type { Env } from "../types";

// ── X (Twitter) API v2 client ────────────────────────────────────────

const TOKEN_URL = "https://api.twitter.com/2/oauth2/token";
const API_BASE = "https://api.twitter.com/2";

export type XTokenResponse = {
  access_token: string;
  refresh_token?: string;
  expires_in?: number; // seconds
  scope?: string;
  token_type?: string;
};

export type XUser = {
  id: string;
  username: string;
  name: string;
  description?: string;
  profile_image_url?: string;
  public_metrics?: {
    followers_count?: number;
    following_count?: number;
    tweet_count?: number;
    listed_count?: number;
  };
};

export type XTweet = {
  tweetId: string;
  text: string;
  tweetedAt?: Date;
  likeCount?: number;
  retweetCount?: number;
  replyCount?: number;
};

/** Error carrying the X API status / error code so the UI can surface it. */
export class XApiError extends Error {
  readonly status: number;
  readonly code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "XApiError";
    this.status = status;
    this.code = code;
  }
}

function basicAuth(env: Env): string {
  const id = env.X_CLIENT_ID;
  const secret = env.X_CLIENT_SECRET ?? "";
  return `Basic ${btoa(`${encodeURIComponent(id)}:${encodeURIComponent(secret)}`)}`;
}

/** Exchange an authorization code (PKCE) for tokens. */
export async function exchangeCodeForToken(
  env: Env,
  code: string,
  codeVerifier: string,
  redirectUri: string,
): Promise<XTokenResponse> {
  const resp = await fetch(TOKEN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: basicAuth(env),
    },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      code_verifier: codeVerifier,
      redirect_uri: redirectUri,
    }).toString(),
  });
  const data = (await resp.json().catch(() => ({}))) as Partial<XTokenResponse> & {
    error?: string;
    error_description?: string;
  };
  if (!resp.ok || !data.access_token) {
    throw new XApiError(
      `X token exchange failed: ${data.error ?? resp.status} ${data.error_description ?? ""}`.trim(),
      resp.status,
      data.error,
    );
  }
  return data as XTokenResponse;
}

async function refreshTokenRequest(env: Env, refreshToken: string): Promise<XTokenResponse> {
  const resp = await fetch(TOKEN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: basicAuth(env),
    },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    }).toString(),
  });
  const data = (await resp.json().catch(() => ({}))) as Partial<XTokenResponse> & {
    error?: string;
    error_description?: string;
  };
  if (!resp.ok || !data.access_token) {
    throw new XApiError(
      `X token refresh failed: ${data.error ?? resp.status} ${data.error_description ?? ""}`.trim(),
      resp.status,
      data.error,
    );
  }
  return data as XTokenResponse;
}

// ── Token persistence ────────────────────────────────────────────────

export async function saveXToken(
  db: Db,
  userId: number,
  token: XTokenResponse,
  fallbackRefreshToken?: string,
): Promise<void> {
  const expiresAt = Math.floor(Date.now() / 1000) + (token.expires_in ?? 7200);
  const refreshToken = token.refresh_token ?? fallbackRefreshToken ?? null;
  await db
    .insert(schema.xTokens)
    .values({
      userId,
      accessToken: token.access_token,
      refreshToken,
      expiresAt,
      scope: token.scope ?? null,
    })
    .onConflictDoUpdate({
      target: schema.xTokens.userId,
      set: {
        accessToken: token.access_token,
        refreshToken,
        expiresAt,
        scope: token.scope ?? null,
        updatedAt: new Date(),
      },
    });
}

export async function getXToken(db: Db, userId: number): Promise<XToken | undefined> {
  const rows = await db
    .select()
    .from(schema.xTokens)
    .where(eq(schema.xTokens.userId, userId))
    .limit(1);
  return rows.at(0);
}

/**
 * Return a valid X access token for the user, refreshing when the stored
 * token expires within 60s. X rotates refresh tokens, so the rotated pair
 * is persisted every time.
 */
export async function getValidXToken(
  d1: D1Database,
  userId: number,
  env: Env,
): Promise<string> {
  const db = getDb(d1);
  const row = await getXToken(db, userId);
  if (!row) {
    throw new XApiError("No X connection for this user — sign in with X first.", 401, "no_x_token");
  }
  const nowSec = Math.floor(Date.now() / 1000);
  if (row.expiresAt - 60 > nowSec) return row.accessToken;
  if (!row.refreshToken) {
    throw new XApiError("X token expired and no refresh token is stored — reconnect X.", 401, "no_refresh_token");
  }
  const refreshed = await refreshTokenRequest(env, row.refreshToken);
  await saveXToken(db, userId, refreshed, row.refreshToken);
  return refreshed.access_token;
}

// ── X API reads ──────────────────────────────────────────────────────

async function parseXError(resp: Response): Promise<XApiError> {
  let code: string | undefined;
  let detail = "";
  try {
    const body = (await resp.json()) as {
      error?: string;
      error_description?: string;
      title?: string;
      detail?: string;
      errors?: Array<{ message?: string }>;
    };
    code = body.error ?? body.title;
    detail = body.error_description ?? body.detail ?? body.errors?.[0]?.message ?? "";
  } catch {
    /* non-JSON body */
  }
  return new XApiError(`X API ${resp.status}${code ? ` (${code})` : ""}${detail ? `: ${detail}` : ""}`, resp.status, code);
}

export async function fetchXMe(accessToken: string): Promise<XUser> {
  const resp = await fetch(
    `${API_BASE}/users/me?user.fields=profile_image_url,description,public_metrics,name,username`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  if (!resp.ok) throw await parseXError(resp);
  const data = (await resp.json()) as { data?: XUser };
  if (!data.data) throw new XApiError("X /users/me returned no user", 502);
  return data.data;
}

type TweetsPage = {
  data?: Array<{
    id: string;
    text: string;
    created_at?: string;
    public_metrics?: { like_count?: number; retweet_count?: number; reply_count?: number };
  }>;
  meta?: { next_token?: string; result_count?: number };
};

const MAX_PAGES = 32; // 32 × 100 = 3200 tweets (X user-timeline cap)

/**
 * Fetch the user's full timeline (excluding retweets), newest-first.
 * - 401 → one retry with a freshly refreshed token.
 * - 429 → wait for x-rate-limit-reset once, then bail with a clear error.
 */
export async function fetchAllTweets(
  d1: D1Database,
  userId: number,
  env: Env,
  xUserId: string,
): Promise<XTweet[]> {
  let accessToken = await getValidXToken(d1, userId, env);
  let refreshedAfter401 = false;
  let waitedFor429 = false;

  const tweets: XTweet[] = [];
  let paginationToken: string | undefined;

  for (let page = 0; page < MAX_PAGES; page++) {
    const url = new URL(`${API_BASE}/users/${xUserId}/tweets`);
    url.searchParams.set("max_results", "100");
    url.searchParams.set("tweet.fields", "created_at,public_metrics");
    url.searchParams.set("exclude", "retweets");
    if (paginationToken) url.searchParams.set("pagination_token", paginationToken);

    let resp = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (resp.status === 401 && !refreshedAfter401) {
      refreshedAfter401 = true;
      accessToken = await getValidXToken(d1, userId, env); // refreshes if near expiry
      resp = await fetch(url.toString(), {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
    }

    if (resp.status === 429) {
      if (waitedFor429) throw await parseXError(resp);
      waitedFor429 = true;
      const reset = Number(resp.headers.get("x-rate-limit-reset"));
      const waitMs = Number.isFinite(reset) ? reset * 1000 - Date.now() + 250 : 0;
      if (waitMs > 0 && waitMs <= 15 * 60 * 1000) {
        await new Promise((r) => setTimeout(r, waitMs));
        page--; // retry the same page
        continue;
      }
      throw new XApiError(
        "X API rate limited (429) and reset is too far out — try again later.",
        429,
        "rate_limited",
      );
    }

    if (!resp.ok) throw await parseXError(resp);

    const body = (await resp.json()) as TweetsPage;
    for (const t of body.data ?? []) {
      tweets.push({
        tweetId: t.id,
        text: t.text,
        tweetedAt: t.created_at ? new Date(t.created_at) : undefined,
        likeCount: t.public_metrics?.like_count ?? 0,
        retweetCount: t.public_metrics?.retweet_count ?? 0,
        replyCount: t.public_metrics?.reply_count ?? 0,
      });
    }
    paginationToken = body.meta?.next_token;
    if (!paginationToken) break;
  }

  return tweets;
}

// ── Full sync: fetch timeline → mint snapshot ────────────────────────

export type SyncResult = {
  synced: boolean;
  tweetCount: number;
  snapshotNumber?: number;
  handle?: string;
  error?: string;
};

/**
 * Fetch everything we can about the user's X account and mint a snapshot
 * under their handle. Mints even with 0 tweets so /u/<handle> resolves.
 */
export async function syncSnapshotFromX(
  d1: D1Database,
  userId: number,
  env: Env,
): Promise<SyncResult> {
  try {
    const accessToken = await getValidXToken(d1, userId, env);
    const me = await fetchXMe(accessToken);
    const tweets = await fetchAllTweets(d1, userId, env, me.id);
    const minted = await mintSnapshot(d1, {
      handle: me.username,
      displayName: me.name,
      bio: me.description,
      ownerId: userId,
      source: "x-api",
      note: "Synced from X API",
      tweets,
    });
    return {
      synced: true,
      tweetCount: tweets.length,
      snapshotNumber: minted.snapshotNumber,
      handle: me.username,
    };
  } catch (err) {
    const message =
      err instanceof XApiError
        ? err.message
        : `X sync failed: ${err instanceof Error ? err.message : String(err)}`;
    console.error("[x-sync]", message);
    return { synced: false, tweetCount: 0, error: message };
  }
}

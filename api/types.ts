/** Cloudflare Worker bindings shared across the API surface. */
export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  X_CLIENT_ID: string;
  X_CLIENT_SECRET?: string;
  AUTH_SECRET?: string;
  OAUTH_CALLBACK_PATH?: string;
  OWNER_UNION_ID?: string;
}

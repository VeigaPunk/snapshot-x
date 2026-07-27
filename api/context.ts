import type { FetchCreateContextFnOptions } from "@trpc/server/adapters/fetch";
import type { User } from "@db/schema";
import { authenticateRequest } from "./auth";
import { getDb, type Db } from "./queries/connection";
import type { Env } from "./types";

export type TrpcContext = {
  req: Request;
  resHeaders: Headers;
  env: Env;
  db: Db;
  user?: User;
};

export async function createContext(
  opts: FetchCreateContextFnOptions,
  env: Env,
): Promise<TrpcContext> {
  const ctx: TrpcContext = {
    req: opts.req,
    resHeaders: opts.resHeaders,
    env,
    db: getDb(env.DB),
  };
  try {
    ctx.user = await authenticateRequest(opts.req.headers, env);
  } catch {
    // Authentication is optional here
  }
  return ctx;
}

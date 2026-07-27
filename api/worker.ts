import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { appRouter } from "./router";
import { createContext } from "./context";
import { authApp } from "./auth";
import { ssrApp } from "./ssr";
import type { Env } from "./types";

const app = new Hono<{ Bindings: Env }>();

app.use(bodyLimit({ maxSize: 50 * 1024 * 1024 }));

// GitHub OAuth (/api/auth/github, /api/oauth/callback)
app.route("/", authApp);

// Crawler-first SSR routes (public snapshot HTML, sitemap, robots, llms)
app.route("/", ssrApp);

app.use("/api/trpc/*", async (c) => {
  return fetchRequestHandler({
    endpoint: "/api/trpc",
    req: c.req.raw,
    router: appRouter,
    createContext: (opts) => createContext(opts, c.env),
  });
});
app.all("/api/*", (c) => c.json({ error: "Not Found" }, 404));

// Everything else → static assets (SPA fallback via not_found_handling)
app.all("*", (c) => c.env.ASSETS.fetch(c.req.raw));

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext) {
    return app.fetch(request, env, ctx);
  },
};

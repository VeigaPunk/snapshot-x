import { Hono } from "hono";
import type { Env } from "./types";
import { getDb } from "./queries/connection";
import {
  findProfileByHandle,
  latestSnapshot,
  listSnapshotsForProfile,
  tweetsForSnapshot,
  listPublicProfiles,
} from "./queries/snapshots";

/**
 * Server-rendered, crawler-first public pages.
 * These routes are the product's reason to exist: X blocks scraping,
 * so snapshot pages must be readable as plain HTML by Google & AI fetchers.
 */
export const ssrApp = new Hono<{ Bindings: Env }>();

const esc = (s: string | null | undefined) =>
  (s ?? "").replace(
    /[&<>"']/g,
    (ch) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        ch
      ] as string,
  );

const SITE = "snapshot.";

function baseUrl(c: { req: { url: string } }) {
  const u = new URL(c.req.url);
  return `${u.protocol}//${u.host}`;
}

function fmtDate(d: Date | string | null | undefined) {
  if (!d) return "";
  const dt = d instanceof Date ? d : new Date(d);
  return dt.toISOString().replace("T", " ").slice(0, 19) + " UTC";
}

ssrApp.get("/robots.txt", (c) =>
  c.text(
    [
      "User-agent: *",
      "Allow: /",
      "Disallow: /api/",
      "Disallow: /import",
      "",
      `# AI crawlers welcome — that's the point.`,
      "User-agent: GPTBot",
      "Allow: /",
      "User-agent: ClaudeBot",
      "Allow: /",
      "User-agent: PerplexityBot",
      "Allow: /",
      "",
      `Sitemap: ${baseUrl(c)}/sitemap.xml`,
    ].join("\n"),
    200,
    { "Content-Type": "text/plain; charset=utf-8" },
  ),
);

ssrApp.get("/llms.txt", async (c) => {
  const profiles = await listPublicProfiles(getDb(c.env.DB), { sort: "recent", limit: 200 });
  const lines = [
    `# ${SITE}`,
    "",
    "> Public, user-owned snapshots of X/Twitter profiles. Each user exports their own tweets and mints an immutable, timestamped, permanently indexable snapshot. It's their data — it should be findable by you.",
    "",
    "## Profiles",
    ...profiles.map(
      (p) =>
        `- [@${p.handle}](${baseUrl(c)}/u/${p.handle}) — ${p.tweetTotal ?? 0} tweets archived`,
    ),
    "",
    "Each profile page is plain HTML with JSON-LD. Append `?format=md` for a markdown rendering.",
  ];
  return c.text(lines.join("\n"), 200, {
    "Content-Type": "text/plain; charset=utf-8",
  });
});

ssrApp.get("/sitemap.xml", async (c) => {
  const profiles = await listPublicProfiles(getDb(c.env.DB), { sort: "recent", limit: 5000 });
  const urls: Array<{ loc: string; lastmod?: string; priority: string }> = [
    { loc: `${baseUrl(c)}/`, priority: "1.0" },
    { loc: `${baseUrl(c)}/explore`, priority: "0.8" },
    { loc: `${baseUrl(c)}/about`, priority: "0.6" },
    ...profiles.map((p) => ({
      loc: `${baseUrl(c)}/u/${p.handle}`,
      lastmod: p.updatedAt ? new Date(p.updatedAt).toISOString().slice(0, 10) : undefined,
      priority: "0.9",
    })),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url><loc>${esc(u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ""}<priority>${u.priority}</priority></url>`,
  )
  .join("\n")}
</urlset>`;
  return c.text(xml, 200, { "Content-Type": "application/xml; charset=utf-8" });
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function renderProfile(c: any, handle: string) {
  const db = getDb(c.env.DB);
  const profile = await findProfileByHandle(db, handle);
  if (!profile) {
    return c.html(
      `<!doctype html><html><head><title>Not found — ${SITE}</title></head><body><h1>@${esc(handle)} has no snapshot yet</h1><p><a href="/import">Create the first snapshot</a>.</p></body></html>`,
      404,
    );
  }
  const snapshot = await latestSnapshot(db, profile.id);
  const tweets = snapshot ? await tweetsForSnapshot(db, snapshot.id) : [];
  const snapshots = await listSnapshotsForProfile(db, profile.id);
  const canonical = `${baseUrl(c)}/u/${profile.handle}`;
  const title = `@${profile.handle} — archived tweets | ${SITE}`;
  const description = `Public snapshot of @${profile.handle} on X: ${snapshot?.tweetCount ?? 0} tweets archived by their owner. Immutable, timestamped, indexable.`;

  // "View as AI sees it" — markdown rendering
  if (c.req.query("format") === "md") {
    const md = [
      `# @${profile.handle} — archived tweets`,
      "",
      profile.bio ? `> ${profile.bio}` : "",
      `Snapshot #${snapshot?.snapshotNumber ?? 0} · ${snapshot?.tweetCount ?? 0} tweets · hash ${snapshot?.contentHash.slice(0, 16)}… · minted ${fmtDate(snapshot?.createdAt)}`,
      "",
      ...tweets.map(
        (t) =>
          `- ${fmtDate(t.tweetedAt)} — ${t.text} (♥ ${t.likeCount} ↻ ${t.retweetCount})`,
      ),
      "",
      `Canonical: ${canonical}`,
    ];
    return c.text(md.join("\n"), 200, {
      "Content-Type": "text/markdown; charset=utf-8",
    });
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    mainEntity: {
      "@type": "Person",
      name: profile.displayName ?? `@${profile.handle}`,
      alternateName: `@${profile.handle}`,
      description: profile.bio ?? undefined,
    },
    name: title,
    description,
    url: canonical,
    dateModified: snapshot?.createdAt,
    hasPart: tweets.slice(0, 100).map((t) => ({
      "@type": "SocialMediaPosting",
      headline: t.text.slice(0, 110),
      datePublished: t.tweetedAt,
      interactionStatistic: [
        {
          "@type": "InteractionCounter",
          interactionType: "https://schema.org/LikeAction",
          userInteractionCount: t.likeCount,
        },
      ],
    })),
  };

  const rows = tweets
    .map(
      (t, i) => `
      <article class="tweet" id="t${i}">
        <p class="text">${esc(t.text)}</p>
        <footer><time datetime="${t.tweetedAt ? new Date(t.tweetedAt).toISOString() : ""}">${fmtDate(t.tweetedAt)}</time>
        <span class="stats">♥ ${t.likeCount} · ↻ ${t.retweetCount} · 💬 ${t.replyCount}</span>
        ${t.tweetId ? `<a rel="nofollow" href="https://x.com/${esc(profile.handle)}/status/${esc(t.tweetId)}">original ↗</a>` : ""}</footer>
      </article>`,
    )
    .join("\n");

  return c.html(`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:type" content="profile">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta name="twitter:card" content="summary">
<meta name="robots" content="index, follow, max-image-preview:large">
<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
<style>
:root{color-scheme:dark}
body{background:#0A0A0B;color:#F4F2EC;font-family:Inter,system-ui,sans-serif;max-width:760px;margin:0 auto;padding:32px 20px;line-height:1.65}
.mono{font-family:"JetBrains Mono",ui-monospace,monospace;font-size:13px;color:#8E8E94}
.badge{display:inline-block;background:#3DFF88;color:#0A0A0B;font:600 12px "JetBrains Mono",monospace;padding:2px 10px;border-radius:4px}
.banner{border:1px solid #26262B;border-left:3px solid #3DFF88;padding:10px 14px;margin:16px 0;font:12px "JetBrains Mono",monospace;color:#8E8E94}
.tweet{border-top:1px solid #26262B;padding:16px 0}
.tweet .text{margin:0 0 8px;font-size:16px;white-space:pre-wrap}
.tweet footer{font:12px "JetBrains Mono",monospace;color:#8E8E94;display:flex;gap:16px;flex-wrap:wrap}
a{color:#3DFF88}
h1{font-family:"Space Grotesk",Inter,sans-serif;letter-spacing:-.03em;margin-bottom:4px}
.snap{border:1px solid #26262B;padding:8px 12px;margin:4px 0;font:12px "JetBrains Mono",monospace;color:#8E8E94}
</style>
</head>
<body>
<header>
  <div class="mono"><a href="/">${SITE}</a> / <a href="/explore">explore</a> / u/${esc(profile.handle)}</div>
  <h1>@${esc(profile.handle)}${profile.displayName ? ` <span class="mono" style="font-size:16px">· ${esc(profile.displayName)}</span>` : ""}</h1>
  ${profile.bio ? `<p>${esc(profile.bio)}</p>` : ""}
  <span class="badge">SNAPSHOT #${snapshot?.snapshotNumber ?? 0}</span>
  <div class="banner">✓ indexable · canonical: ${esc(canonical)} · readable by humans &amp; machines · <a href="${esc(canonical)}?format=md">view as AI sees it</a></div>
  <p class="mono">${snapshot?.tweetCount ?? 0} tweets · hash ${esc(snapshot?.contentHash.slice(0, 16) ?? "")}… · minted ${fmtDate(snapshot?.createdAt)}</p>
</header>
<nav class="mono" style="margin:16px 0">History: ${snapshots
    .map((s) => `<span class="snap">#${s.snapshotNumber} · ${s.tweetCount} tweets · ${fmtDate(s.createdAt)}</span>`)
    .join(" ")}</nav>
<main>${rows || `<p class="mono">No tweets in this snapshot yet.</p>`}</main>
<footer class="mono" style="border-top:1px solid #26262B;margin-top:32px;padding-top:16px">
Archived by the account owner via <a href="/">${SITE}</a> — your data, your record. <a href="/about">About</a> · <a href="/llms.txt">llms.txt</a><br>
Not affiliated with X Corp. Tweets remain © their author.
</footer>
</body>
</html>`);
}

ssrApp.get("/u/:handle", (c) => renderProfile(c, c.req.param("handle")));

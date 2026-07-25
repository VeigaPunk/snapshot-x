export interface ParsedTweet {
  tweetId?: string;
  text: string;
  tweetedAt?: Date;
  likeCount?: number;
  retweetCount?: number;
  isRetweet?: boolean;
}

export interface ManualLine {
  raw: string;
  tweet?: ParsedTweet;
  error?: string;
}

const num = (v: unknown): number | undefined => {
  const n = parseInt(String(v ?? ""), 10);
  return Number.isFinite(n) ? n : undefined;
};

const parseTwitterDate = (s: unknown): Date | undefined => {
  if (!s || typeof s !== "string") return undefined;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? undefined : d;
};

/** Strip `window.YTD.tweets.partN = ` prefix and return the raw JSON text. */
export function stripYtdPrefix(text: string): string {
  let t = text.trim();
  const m = t.match(/^window\.YTD\.[A-Za-z0-9_.]+\s*=\s*/);
  if (m) t = t.slice(m[0].length);
  if (t.endsWith(";")) t = t.slice(0, -1);
  return t;
}

/** Parse one export file's text into tweets. Throws on unparseable content. */
export function parseExportText(text: string, includeRetweets: boolean): ParsedTweet[] {
  const jsonText = stripYtdPrefix(text);
  let data: unknown;
  try {
    data = JSON.parse(jsonText);
  } catch {
    throw new Error("Not a recognizable export file");
  }
  if (!Array.isArray(data)) throw new Error("Export file is not a tweet array");

  const out: ParsedTweet[] = [];
  for (const item of data) {
    const tw =
      (item as { tweet?: Record<string, unknown> })?.tweet ??
      (item as Record<string, unknown>);
    if (!tw || typeof tw !== "object") continue;
    const text = String(tw.full_text ?? tw.text ?? "").trim();
    if (!text) continue;
    const isRetweet = text.startsWith("RT @");
    if (isRetweet && !includeRetweets) continue;
    out.push({
      tweetId:
        tw.id_str != null
          ? String(tw.id_str)
          : tw.id != null
            ? String(tw.id)
            : undefined,
      text,
      tweetedAt: parseTwitterDate(tw.created_at),
      likeCount: num(tw.favorite_count),
      retweetCount: num(tw.retweet_count),
      isRetweet,
    });
  }
  return out;
}

/** Manual paste: one tweet per line, optional `date | text`. */
export function parseManualText(text: string): ManualLine[] {
  return text
    .split(/\r?\n/)
    .filter((l) => l.trim().length > 0)
    .map((raw) => {
      const parts = raw.split("|");
      if (parts.length >= 2) {
        const dateStr = parts[0].trim();
        const body = parts.slice(1).join("|").trim();
        const d = new Date(dateStr);
        if (Number.isNaN(d.getTime())) {
          return body
            ? { raw, tweet: { text: body }, error: "unrecognized date — kept tweet without one" }
            : { raw, error: "empty tweet text" };
        }
        if (!body) return { raw, error: "empty tweet text" };
        return { raw, tweet: { text: body, tweetedAt: d } };
      }
      const body = raw.trim();
      if (!body) return { raw, error: "empty tweet text" };
      return { raw, tweet: { text: body } };
    });
}

/** Month histogram buckets keyed "YYYY-MM", sorted ascending. */
export function monthHistogram(tweets: ParsedTweet[]): { key: string; count: number }[] {
  const map = new Map<string, number>();
  for (const t of tweets) {
    if (!t.tweetedAt) continue;
    const k = `${t.tweetedAt.getFullYear()}-${String(t.tweetedAt.getMonth() + 1).padStart(2, "0")}`;
    map.set(k, (map.get(k) ?? 0) + 1);
  }
  return [...map.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([key, count]) => ({ key, count }));
}

export function dateRange(tweets: ParsedTweet[]): { min?: Date; max?: Date } {
  let min: Date | undefined;
  let max: Date | undefined;
  for (const t of tweets) {
    if (!t.tweetedAt) continue;
    if (!min || t.tweetedAt < min) min = t.tweetedAt;
    if (!max || t.tweetedAt > max) max = t.tweetedAt;
  }
  return { min, max };
}

export const fmtMonth = (d: Date) =>
  d.toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });

export const HANDLE_RE = /^@?[A-Za-z0-9_]+$/;
export const normalizeHandle = (h: string) => h.replace(/^@/, "").toLowerCase();

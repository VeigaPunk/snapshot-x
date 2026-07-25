import { useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';

export interface AiTweet {
  text: string;
  tweetedAt: Date | string | null;
  likeCount: number;
  retweetCount: number;
}

interface Props {
  handle: string;
  displayName: string | null;
  bio: string | null;
  snapshotNumber: number | null;
  contentHash: string | null;
  mintedAt: Date | string | null;
  tweets: AiTweet[];
}

const fmtDate = (d: Date | string | null) => (d ? new Date(d).toISOString().slice(0, 10) : 'undated');
const fmtIso = (d: Date | string | null) => (d ? new Date(d).toISOString().replace(/\.\d{3}Z$/, 'Z') : 'unknown');

/**
 * "View as AI sees it" — the profile rendered as plain markdown text
 * (JetBrains Mono 14px, pre-wrap). Content "renders" with a fast type-in.
 * Also exposes the real machine endpoint: same URL + ?format=md.
 */
export default function AiMarkdownView({
  handle,
  displayName,
  bio,
  snapshotNumber,
  contentHash,
  mintedAt,
  tweets,
}: Props) {
  const md = buildMarkdown({ handle, displayName, bio, snapshotNumber, contentHash, mintedAt, tweets });
  const [len, setLen] = useState(0);

  useEffect(() => {
    setLen(0);
    const step = Math.max(40, Math.ceil(md.length / 60));
    const iv = setInterval(() => {
      setLen((v) => {
        const next = v + step;
        if (next >= md.length) {
          clearInterval(iv);
          return md.length;
        }
        return next;
      });
    }, 16);
    return () => clearInterval(iv);
  }, [md]);

  const mdUrl = `${window.location.pathname}?format=md`;

  return (
    <div className="border border-ink-line rounded-md bg-ink">
      <div className="flex items-center justify-between gap-4 border-b border-ink-line px-4 py-2.5">
        <p className="font-mono text-xs text-paper-dim">
          plain-text rendering · what a crawler / LLM fetch sees
        </p>
        <a
          href={mdUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 font-mono text-xs text-signal hover:brightness-110"
        >
          open raw markdown (?format=md) <ExternalLink size={12} />
        </a>
      </div>
      <pre className="whitespace-pre-wrap break-words px-5 py-5 font-mono text-sm leading-relaxed text-paper">
        {md.slice(0, len)}
        {len < md.length && <span className="text-signal animate-pulse">▌</span>}
      </pre>
    </div>
  );
}

function buildMarkdown(p: Omit<Props, never>): string {
  const lines: string[] = [];
  lines.push(`# @${p.handle} — snapshot.`);
  lines.push('');
  if (p.displayName) lines.push(`> ${p.displayName}`);
  if (p.bio) lines.push(`> ${p.bio}`);
  if (p.displayName || p.bio) lines.push('');
  lines.push(`snapshot: #${p.snapshotNumber ?? '—'}`);
  lines.push(`minted:   ${fmtIso(p.mintedAt)}`);
  lines.push(`sha256:   ${p.contentHash ?? '—'}`);
  lines.push(`tweets:   ${p.tweets.length}`);
  lines.push('');
  lines.push('---');
  lines.push('');
  for (const t of p.tweets) {
    lines.push(`## ${fmtDate(t.tweetedAt)}`);
    lines.push('');
    lines.push(t.text);
    lines.push('');
    lines.push(`♥ ${t.likeCount} · ↻ ${t.retweetCount} (recorded at mint)`);
    lines.push('');
  }
  lines.push('---');
  lines.push(`canonical: https://snapshot.app/u/${p.handle}`);
  return lines.join('\n');
}

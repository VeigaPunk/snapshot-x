import { Link } from 'react-router';

export interface SnapshotCardProps {
  handle: string;
  name?: string;
  tweetCount: number;
  timestamp: string; // ISO-8601
  hash: string; // short content hash, e.g. "a3f9…c21e"
  snapshotNumber: number;
  className?: string;
}

/**
 * Signature Snapshot Card — bordered card with viewfinder corner ticks,
 * handle, avatar placeholder, tweet count, ISO timestamp, content hash,
 * and a signal-green SNAPSHOT #N badge. Navigates to /u/handle.
 */
export default function SnapshotCard({
  handle,
  name,
  tweetCount,
  timestamp,
  hash,
  snapshotNumber,
  className = '',
}: SnapshotCardProps) {
  return (
    <Link
      to={`/u/${handle.replace(/^@/, '')}`}
      className={`viewfinder block bg-ink-raised border border-ink-line rounded-lg p-6 transition-transform duration-200 hover:-translate-y-1 ${className}`}
    >
      <span className="viewfinder-inner absolute inset-0 pointer-events-none" />
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-full border border-ink-line flex items-center justify-center font-display font-bold text-lg text-paper-dim shrink-0">
          {handle.replace(/^@/, '').charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0">
          <p className="font-display font-bold text-lg text-paper truncate">@{handle.replace(/^@/, '')}</p>
          <p className="font-mono text-xs text-paper-dim">
            {name ? `${name} · ` : ''}
            {tweetCount.toLocaleString()} tweets archived
          </p>
        </div>
      </div>
      <div className="mt-5 space-y-1.5 font-mono text-[13px] text-paper-dim">
        <p>
          sha256: <span className="text-paper">{hash}</span>
        </p>
        <p>{timestamp}</p>
      </div>
      <div className="mt-5">
        <span className="inline-block rounded bg-signal px-3 py-1 font-mono text-xs font-medium text-ink">
          SNAPSHOT #{snapshotNumber} ✓
        </span>
      </div>
    </Link>
  );
}

import { Link } from 'react-router';
import { motion } from 'framer-motion';

export interface ExploreProfile {
  id: number | string;
  handle: string;
  displayName: string | null;
  bio: string | null;
  updatedAt: string | Date;
  tweetTotal: number | null;
}

export function timeAgo(date: string | Date): string {
  const d = new Date(date);
  const diff = Date.now() - d.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}

export function cleanHandle(handle: string): string {
  return handle.replace(/^@/, '');
}

/**
 * Explore grid card — signature snapshot card with viewfinder corners,
 * avatar initial, handle, latest-words quote, tweet count and mint time.
 */
export default function ExploreCard({ profile, index }: { profile: ExploreProfile; index: number }) {
  const handle = cleanHandle(profile.handle);
  const quote = profile.bio?.trim()
    ? profile.bio
    : 'the last thing they said on the record\u2026';

  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.6, delay: (index % 3) * 0.08, ease: 'easeOut' }}
    >
      <Link
        to={`/u/${handle}`}
        className="viewfinder group block h-full bg-ink-raised border border-ink-line rounded-lg p-6 transition-all duration-200 hover:-translate-y-1 hover:border-paper-dim/50"
      >
        <span className="viewfinder-inner absolute inset-0 pointer-events-none" />
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full border border-ink-line bg-ink flex items-center justify-center font-display font-bold text-lg text-paper-dim shrink-0">
            {handle.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="font-mono font-medium text-lg text-paper truncate">@{handle}</p>
            {profile.displayName && (
              <p className="text-sm text-paper-dim truncate">{profile.displayName}</p>
            )}
          </div>
        </div>

        <p className="mt-5 text-sm italic leading-relaxed text-paper-dim line-clamp-2">
          <span className="text-paper-dim/60 transition-colors group-hover:text-signal">&ldquo;</span>
          {quote}
          <span className="text-paper-dim/60 transition-colors group-hover:text-signal">&rdquo;</span>
        </p>

        <div className="mt-5 flex items-center justify-between gap-2 font-mono text-xs text-paper-dim">
          <span>{(profile.tweetTotal ?? 0).toLocaleString()} tweets</span>
          <span className="rounded bg-signal px-2 py-0.5 font-medium text-ink">SNAPSHOT</span>
          <span>minted {timeAgo(profile.updatedAt)}</span>
        </div>
      </Link>
    </motion.div>
  );
}

import { Link } from 'react-router';
import { motion } from 'framer-motion';
import type { ExploreProfile } from './ExploreCard';
import { cleanHandle, timeAgo } from './ExploreCard';

/**
 * 2x-wide Spotlight slot — the profile with the most tweets on record.
 */
export default function SpotlightCard({ profile }: { profile: ExploreProfile }) {
  const handle = cleanHandle(profile.handle);
  const excerpts = [
    profile.bio?.trim() || 'the last thing they said on the record\u2026',
    `${(profile.tweetTotal ?? 0).toLocaleString()} tweets preserved, word for word.`,
    `On the record since ${new Date(profile.updatedAt).toISOString().slice(0, 10)}.`,
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.7, ease: 'easeOut' }}
      className="sm:col-span-2"
    >
      <Link
        to={`/u/${handle}`}
        className="viewfinder group block h-full bg-ink-raised border border-ink-line rounded-lg p-8 transition-all duration-200 hover:-translate-y-1 hover:border-signal/60"
      >
        <span className="viewfinder-inner absolute inset-0 pointer-events-none" />
        <p className="font-mono text-xs tracking-[0.2em] text-signal uppercase">
          Spotlight &middot; Archivist of the day
        </p>
        <div className="mt-5 flex items-center gap-5">
          <div className="w-16 h-16 rounded-full border border-signal/50 bg-ink flex items-center justify-center font-display font-bold text-2xl text-paper shrink-0">
            {handle.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="font-mono font-medium text-2xl text-paper truncate">@{handle}</p>
            {profile.displayName && (
              <p className="text-sm text-paper-dim truncate">{profile.displayName}</p>
            )}
          </div>
        </div>

        <div className="mt-6 space-y-2.5">
          {excerpts.map((line, i) => (
            <p key={i} className="text-sm italic leading-relaxed text-paper-dim line-clamp-1">
              <span className="text-paper-dim/60 transition-colors group-hover:text-signal">&ldquo;</span>
              {line}
              <span className="text-paper-dim/60 transition-colors group-hover:text-signal">&rdquo;</span>
            </p>
          ))}
        </div>

        <div className="mt-6 flex items-center justify-between gap-2 font-mono text-xs text-paper-dim">
          <span>{(profile.tweetTotal ?? 0).toLocaleString()} tweets</span>
          <span className="rounded bg-signal px-2 py-0.5 font-medium text-ink">SNAPSHOT</span>
          <span>minted {timeAgo(profile.updatedAt)}</span>
        </div>
      </Link>
    </motion.div>
  );
}

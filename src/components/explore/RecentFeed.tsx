import { Link } from 'react-router';
import { motion, AnimatePresence } from 'framer-motion';
import { trpc } from '@/providers/trpc';
import { cleanHandle } from './ExploreCard';

function timeStamp(date: string | Date): string {
  return new Date(date).toISOString().slice(11, 19);
}

/**
 * "LIVE · THE LEDGER" — recently minted snapshots, mono ledger rows.
 */
export default function RecentFeed() {
  const { data, isLoading } = trpc.snapshots.explore.useQuery({ sort: 'recent', limit: 8 });

  return (
    <section className="mx-auto max-w-[1200px] px-6 lg:px-12 pb-24">
      <div className="flex items-center gap-3 mb-6">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full rounded-full bg-signal opacity-60 animate-ping [animation-duration:1.5s]" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-signal" />
        </span>
        <h2 className="font-mono text-[13px] tracking-[0.2em] text-paper-dim uppercase">
          Live &middot; The ledger
        </h2>
      </div>

      <div className="border-t border-ink-line">
        {isLoading && (
          <p className="py-6 font-mono text-[13px] text-paper-dim">&middot;&middot;&middot; fetching records &middot;&middot;&middot;</p>
        )}
        <AnimatePresence initial={false}>
          {(data ?? []).map((p, i) => {
            const handle = cleanHandle(p.handle);
            return (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: -16, backgroundColor: 'rgba(26,58,40,0.6)' }}
                animate={{ opacity: 1, y: 0, backgroundColor: 'rgba(26,58,40,0)' }}
                transition={{ duration: 0.6, delay: i * 0.05, backgroundColor: { duration: 2 } }}
                className="border-b border-ink-line"
              >
                <Link
                  to={`/u/${handle}`}
                  className="flex flex-wrap items-baseline gap-x-3 py-3.5 font-mono text-[13px] text-paper-dim hover:text-paper transition-colors"
                >
                  <span className="text-paper-dim/70">{timeStamp(p.updatedAt)}</span>
                  <span className="text-paper">@{handle}</span>
                  <span>
                    minted a snapshot &middot; {(p.tweetTotal ?? 0).toLocaleString()} tweets
                  </span>
                </Link>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </section>
  );
}

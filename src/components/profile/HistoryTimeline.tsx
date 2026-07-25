import { useRef } from 'react';
import { Link } from 'react-router';
import { motion, useInView } from 'framer-motion';

export interface HistoryNode {
  snapshotNumber: number;
  tweetCount: number;
  createdAt: Date | string;
}

interface Props {
  handle: string;
  snapshots: HistoryNode[];
  currentNumber: number;
}

const fmtDate = (d: Date | string) => new Date(d).toISOString().slice(0, 10);
const fmtFull = (d: Date | string) => new Date(d).toISOString().replace(/\.\d{3}Z$/, 'Z');

/**
 * Horizontal snapshot history timeline. Line draws left→right on scroll
 * into view; nodes pop in with stagger. Current snapshot = filled signal
 * dot + CURRENT chip; past nodes are hollow circles linking to /u/handle/N.
 */
export default function HistoryTimeline({ handle, snapshots, currentNumber }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '-80px' });

  const sorted = [...snapshots].sort((a, b) => a.snapshotNumber - b.snapshotNumber);
  if (sorted.length === 0) return null;

  return (
    <section aria-label="Snapshot history" className="mt-16">
      <p className="ledger-caption">— History</p>
      <div ref={ref} className="relative mt-10 overflow-x-auto pb-4">
        <div className="relative min-w-max px-2">
          {/* connecting hairline, drawn left→right */}
          <motion.div
            className="absolute top-[7px] left-2 right-2 h-px bg-ink-line origin-left"
            initial={{ scaleX: 0 }}
            animate={inView ? { scaleX: 1 } : {}}
            transition={{ duration: 0.8, ease: 'easeOut' }}
          />
          <ol className="relative flex items-start gap-14">
            {sorted.map((s, i) => {
              const isCurrent = s.snapshotNumber === currentNumber;
              const node = (
                <>
                  <span
                    className={`block w-[15px] h-[15px] rounded-full transition-shadow duration-200 ${
                      isCurrent
                        ? 'bg-signal'
                        : 'bg-ink border border-paper-dim group-hover:border-signal group-hover:shadow-[0_0_0_4px_rgba(61,255,136,0.15)]'
                    }`}
                  />
                  <span className="mt-3 font-mono text-xs text-paper-dim group-hover:text-paper transition-colors">
                    {fmtDate(s.createdAt)}
                  </span>
                  <span className="font-mono text-[13px] text-paper">
                    #{s.snapshotNumber}
                    <span className="text-paper-dim"> · {s.tweetCount.toLocaleString()} tw</span>
                  </span>
                  {isCurrent && (
                    <span className="mt-1 inline-block rounded bg-signal px-2 py-0.5 font-mono text-[10px] font-medium text-ink">
                      CURRENT
                    </span>
                  )}
                  {/* tooltip */}
                  <span className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded border border-ink-line bg-ink-raised px-2 py-0.5 font-mono text-[11px] text-paper-dim opacity-0 transition-opacity duration-150 group-hover:opacity-100">
                    {fmtFull(s.createdAt)}
                  </span>
                </>
              );
              const cls = 'group relative flex flex-col items-center text-center';
              return (
                <motion.li
                  key={s.snapshotNumber}
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={inView ? { opacity: 1, scale: 1 } : {}}
                  transition={{ delay: 0.15 + i * 0.06, duration: 0.3 }}
                >
                  {isCurrent ? (
                    <span className={cls}>{node}</span>
                  ) : (
                    <Link to={`/u/${handle}/${s.snapshotNumber}`} className={cls} title={`View snapshot #${s.snapshotNumber}`}>
                      {node}
                    </Link>
                  )}
                </motion.li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}

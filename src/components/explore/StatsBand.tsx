import { useEffect, useRef } from 'react';
import { motion, useInView, animate } from 'framer-motion';
import { trpc } from '@/providers/trpc';

function CountUp({ value, format }: { value: number; format: (n: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });

  useEffect(() => {
    if (!inView || !ref.current) return;
    const controls = animate(0, value, {
      duration: 1.2,
      ease: [0.25, 0.1, 0.25, 1],
      onUpdate: (v) => {
        if (ref.current) ref.current.textContent = format(Math.round(v));
      },
    });
    return () => controls.stop();
  }, [inView, value, format]);

  return <span ref={ref}>{format(0)}</span>;
}

const compact = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n.toLocaleString();

/**
 * Full-width stats interlude — count-up numbers with hairline dividers.
 */
export default function StatsBand() {
  const { data } = trpc.snapshots.stats.useQuery();

  const stats = [
    { value: data?.profileCount ?? 0, label: 'PROFILES', format: (n: number) => n.toLocaleString() },
    { value: data?.tweetCount ?? 0, label: 'TWEETS ON RECORD', format: compact },
    { value: data?.snapshotCount ?? 0, label: 'SNAPSHOTS MINTED', format: (n: number) => n.toLocaleString() },
    { value: null, label: 'RETENTION', display: '\u221E' },
  ];

  return (
    <section className="border-y border-ink-line bg-ink-raised">
      <div className="mx-auto max-w-[1200px] px-6 lg:px-12 py-14 grid grid-cols-2 lg:grid-cols-4">
        {stats.map((s, i) => (
          <div key={s.label} className="flex items-stretch">
            {i > 0 && (
              <motion.div
                initial={{ scaleY: 0 }}
                whileInView={{ scaleY: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: i * 0.1 }}
                className="hidden lg:block w-px bg-ink-line origin-top mr-10"
              />
            )}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: i * 0.1 }}
              className="py-4"
            >
              <p className="font-display font-bold text-4xl tracking-[-0.03em] text-paper">
                {s.display ?? <CountUp value={s.value ?? 0} format={s.format!} />}
              </p>
              <p className="mt-2 font-mono text-xs tracking-[0.2em] text-paper-dim">{s.label}</p>
            </motion.div>
          </div>
        ))}
      </div>
    </section>
  );
}

import { motion } from 'framer-motion';
import { Clock, Hash, GitCommitHorizontal } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

const CARDS: { icon: LucideIcon; title: string; body: string }[] = [
  {
    icon: Clock,
    title: 'Timestamped',
    body: 'Every snapshot carries an ISO-8601 mint time. History is ordered, not rewritten.',
  },
  {
    icon: Hash,
    title: 'Hashed',
    body: "A SHA-256 of the full contents is published with each snapshot. Anyone can verify a record wasn't altered.",
  },
  {
    icon: GitCommitHorizontal,
    title: 'Versioned',
    body: 'Want to update? Mint snapshot #2. #1 stays. Your profile shows the full chain \u2014 growth is part of the record.',
  },
];

/**
 * Section 3 — How immutability works (3-column explainer).
 */
export default function Immutability() {
  return (
    <section className="mx-auto max-w-[1200px] px-6 lg:px-12 py-28">
      <p className="ledger-caption mb-14">&mdash; The record</p>
      <div className="grid gap-6 md:grid-cols-3">
        {CARDS.map((card, i) => (
          <motion.div
            key={card.title}
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.7, delay: i * 0.15, ease: 'easeOut' }}
            className="group border border-ink-line rounded-lg bg-ink-raised p-8 transition-colors hover:border-signal/50"
          >
            <card.icon
              size={32}
              strokeWidth={1.5}
              className="text-signal transition-transform duration-500 group-hover:scale-110"
            />
            <h3 className="mt-6 font-display font-bold text-[28px] tracking-[-0.03em] text-paper">
              {card.title}
            </h3>
            <p className="mt-3 leading-relaxed text-paper-dim">{card.body}</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

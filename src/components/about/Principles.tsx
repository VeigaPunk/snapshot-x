import { motion } from 'framer-motion';

const PRINCIPLES: { id: string; title: string; gloss: string }[] = [
  {
    id: 'P1',
    title: 'Your data, your call.',
    gloss: 'Publish, unlist, or delete. One click, no dark patterns.',
  },
  {
    id: 'P2',
    title: 'No scraping, ever.',
    gloss: 'We only process exports you hand us yourself.',
  },
  {
    id: 'P3',
    title: 'Open by default.',
    gloss: 'Server-rendered HTML, sitemap.xml, llms.txt. Crawlers are guests of honor.',
  },
  {
    id: 'P4',
    title: 'No feed, no algorithm.',
    gloss: "No infinite scroll of other people's outrage. Just records.",
  },
  {
    id: 'P5',
    title: 'Independent.',
    gloss: 'Not affiliated with X Corp. No ads. Free for individuals.',
  },
];

/**
 * Section 4 — Principles list (typographic ledger).
 */
export default function Principles() {
  return (
    <section className="mx-auto max-w-[760px] px-6 lg:px-12 py-28">
      <p className="ledger-caption mb-14">&mdash; Principles</p>
      <div className="border-t border-ink-line">
        {PRINCIPLES.map((p, i) => (
          <motion.div
            key={p.id}
            initial={{ opacity: 0, x: i % 2 === 0 ? -24 : 24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.6, delay: i * 0.1, ease: 'easeOut' }}
            className="group border-b border-ink-line py-7"
          >
            <div className="flex items-baseline gap-5">
              <span className="font-mono text-[13px] tracking-[0.2em] text-paper-dim transition-colors group-hover:text-signal shrink-0">
                {p.id}
              </span>
              <div>
                <h3 className="font-display font-bold text-2xl tracking-[-0.02em] text-paper">
                  {p.title}
                </h3>
                <p className="mt-1.5 text-[15px] text-paper-dim">{p.gloss}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

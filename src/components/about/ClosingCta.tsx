import { Link } from 'react-router';
import { motion } from 'framer-motion';

/**
 * Section 6 — Closing CTA with breathing signal glow.
 */
export default function ClosingCta() {
  return (
    <section className="relative overflow-hidden py-32 text-center">
      <motion.div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[420px] w-[420px] rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(61,255,136,0.09), transparent 65%)' }}
        animate={{ scale: [1, 1.15, 1], opacity: [0.7, 1, 0.7] }}
        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
      />
      <div className="relative mx-auto max-w-[720px] px-6">
        <motion.h2
          initial={{ opacity: 0, y: 32 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
          className="font-display font-bold text-[36px] md:text-5xl tracking-[-0.03em] text-paper"
        >
          Put yourself on the record.
        </motion.h2>
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, delay: 0.15, ease: 'easeOut' }}
        >
          <Link
            to="/import"
            className="mt-10 inline-block rounded-lg bg-signal px-8 py-4 font-semibold text-ink transition hover:brightness-110 hover:scale-[1.02] active:scale-[0.97]"
          >
            Create your snapshot &rarr;
          </Link>
          <p className="mt-6 font-mono text-[13px] text-paper-dim">
            free &middot; five minutes &middot; forever findable
          </p>
        </motion.div>
      </div>
    </section>
  );
}

import { useEffect } from 'react';
import { useLocation } from 'react-router';
import { motion } from 'framer-motion';
import Manifesto from '@/components/about/Manifesto';
import Immutability from '@/components/about/Immutability';
import Principles from '@/components/about/Principles';
import Faq from '@/components/about/Faq';
import ClosingCta from '@/components/about/ClosingCta';

const H1 = "Platforms rent you an audience. They don't own your words.";

export default function About() {
  const { pathname, hash } = useLocation();

  // /faq and /about#faq land on the FAQ section
  useEffect(() => {
    if (pathname === '/faq' || hash === '#faq') {
      const t = setTimeout(() => {
        document.getElementById('faq')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 400);
      return () => clearTimeout(t);
    }
  }, [pathname, hash]);

  return (
    <div>
      {/* Section 1 — Hero statement */}
      <section className="mx-auto max-w-[900px] px-6 lg:px-12 pt-[100px] pb-24 text-center">
        <p className="ledger-caption mb-12">&mdash; About</p>
        <h1 className="font-display font-bold text-[38px] md:text-[72px] leading-[1.05] tracking-[-0.03em] text-paper">
          {H1.split(' ').map((word, i) => (
            <motion.span
              key={i}
              className="inline-block mr-[0.26em]"
              initial={{ opacity: 0, y: 48 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.07 * i, ease: [0.16, 1, 0.3, 1] }}
            >
              {word}
            </motion.span>
          ))}
        </h1>
        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.8, delay: 0.9, ease: 'easeOut' }}
          className="mx-auto mt-8 h-px w-40 bg-signal origin-center"
        />
        <motion.p
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 1.0, ease: 'easeOut' }}
          className="mx-auto mt-8 max-w-[620px] text-lg leading-relaxed text-paper-dim"
        >
          Snapshot is a public record for your own posts &mdash; minted from your own data,
          on your own terms.
        </motion.p>
      </section>

      {/* Section 2 — Pinned manifesto */}
      <Manifesto />

      {/* Section 3 — How immutability works */}
      <Immutability />

      {/* Section 4 — Principles ledger */}
      <Principles />

      {/* Section 5 — FAQ (id="faq") */}
      <Faq />

      {/* Section 6 — Closing CTA */}
      <ClosingCta />
    </div>
  );
}

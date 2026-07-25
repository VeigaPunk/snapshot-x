import { motion } from 'framer-motion';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

const FAQS: { q: string; a: string }[] = [
  {
    q: 'Is this legal?',
    a: 'Yes. You use X\u2019s own "Download your data" feature \u2014 your legal right. You publish your own words on your own page.',
  },
  {
    q: 'Does Snapshot scrape X?',
    a: 'Never. We have no X credentials, use no X API, and send no requests to X\u2019s servers.',
  },
  {
    q: 'How do I get my export?',
    a: 'X \u2192 Settings \u2192 Your account \u2192 Download an archive of your data. Extract the zip; data/tweet.js is the file you drop in.',
  },
  {
    q: 'Will Google and AI tools really see my page?',
    a: 'Yes. Pages are server-rendered public HTML with canonical URLs, a sitemap, and llms.txt. No login walls, no JS-required content.',
  },
  {
    q: 'Can I edit a snapshot?',
    a: 'No \u2014 that\u2019s the point. Mint a new one; the old one stays in your history. You can delete any snapshot entirely.',
  },
  {
    q: 'What if I delete my account here?',
    a: 'Everything is removed within 24 hours, including from our caches. (Search engines\u2019 own caches expire on their own schedule.)',
  },
  {
    q: 'What does it cost?',
    a: 'Free for individuals. We may add paid team/archivist tiers later; the public record stays free.',
  },
  {
    q: 'Who made this?',
    a: 'A small independent team that thinks the open web is worth keeping. Not affiliated with X Corp.',
  },
];

/**
 * Section 5 — FAQ accordion (id="faq" anchor, also serves /faq).
 */
export default function Faq() {
  return (
    <section id="faq" className="mx-auto max-w-[800px] px-6 lg:px-12 py-28 scroll-mt-24">
      <p className="ledger-caption mb-14">&mdash; FAQ</p>
      <motion.div
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.1 }}
        variants={{
          hidden: {},
          show: { transition: { staggerChildren: 0.08 } },
        }}
      >
        <Accordion type="single" collapsible className="w-full">
          {FAQS.map((item, i) => (
            <motion.div
              key={i}
              variants={{
                hidden: { opacity: 0, y: 20 },
                show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } },
              }}
            >
              <AccordionItem value={`q${i + 1}`} className="border-ink-line group">
                <AccordionTrigger className="hover:no-underline py-6 text-left">
                  <span className="flex items-baseline gap-5">
                    <span className="font-mono text-[13px] tracking-[0.2em] text-paper-dim transition-colors group-data-[state=open]:text-signal shrink-0">
                      Q{i + 1}
                    </span>
                    <span className="font-display font-bold text-xl tracking-[-0.02em] text-paper">
                      {item.q}
                    </span>
                  </span>
                </AccordionTrigger>
                <AccordionContent className="pl-0 md:pl-[52px] pb-6 leading-relaxed text-paper-dim">
                  {item.a}
                </AccordionContent>
              </AccordionItem>
            </motion.div>
          ))}
        </Accordion>
      </motion.div>
    </section>
  );
}

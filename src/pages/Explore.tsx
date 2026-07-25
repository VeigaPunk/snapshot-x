import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { motion } from 'framer-motion';
import { Search } from 'lucide-react';
import { trpc } from '@/providers/trpc';
import ExploreCard from '@/components/explore/ExploreCard';
import SpotlightCard from '@/components/explore/SpotlightCard';
import StatsBand from '@/components/explore/StatsBand';
import RecentFeed from '@/components/explore/RecentFeed';

type Sort = 'recent' | 'tweets' | 'handle';

const CHIPS: { label: string; sort: Sort }[] = [
  { label: 'All', sort: 'recent' },
  { label: 'Most tweets', sort: 'tweets' },
  { label: 'Recently minted', sort: 'recent' },
  { label: 'A\u2013Z', sort: 'handle' },
];

const H1 = "Everyone who's on the record.";

export default function Explore() {
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [sort, setSort] = useState<Sort>('recent');
  const [activeChip, setActiveChip] = useState('All');

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  const query = useMemo(
    () => ({
      ...(debounced ? { search: debounced } : {}),
      sort,
      limit: 60,
    }),
    [debounced, sort],
  );

  const { data, isLoading, isFetching } = trpc.snapshots.explore.useQuery(query);
  const spotlightQuery = trpc.snapshots.explore.useQuery({ sort: 'tweets', limit: 1 });

  const profiles = data ?? [];
  const spotlight = !debounced && sort !== 'tweets' ? spotlightQuery.data?.[0] : undefined;
  const gridProfiles = spotlight ? profiles.filter((p) => p.id !== spotlight.id) : profiles;
  const hasResults = gridProfiles.length > 0 || Boolean(spotlight);

  return (
    <div>
      {/* Section 1 — Header + search */}
      <section className="mx-auto max-w-[1200px] px-6 lg:px-12 pt-20 pb-16">
        <p className="ledger-caption mb-10">&mdash; Explore</p>
        <h1 className="font-display font-bold text-[40px] md:text-[56px] leading-[1.05] tracking-[-0.03em] text-paper max-w-[800px]">
          {H1.split(' ').map((word, i) => (
            <motion.span
              key={i}
              className="inline-block mr-[0.28em]"
              initial={{ opacity: 0, y: 32 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.08 * i, ease: 'easeOut' }}
            >
              {word}
            </motion.span>
          ))}
        </h1>
        <motion.p
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.5, ease: 'easeOut' }}
          className="mt-5 max-w-[560px] text-lg leading-relaxed text-paper-dim"
        >
          Every snapshot below is public, timestamped, and readable by any human or machine.
        </motion.p>

        {/* Search bar */}
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.6, ease: 'easeOut' }}
          className="mt-10 flex h-16 items-center gap-4 rounded-lg border border-ink-line bg-ink-raised px-5 focus-within:border-signal/60 transition-colors"
        >
          <Search size={20} className="text-paper-dim shrink-0" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="search handles, names, or tweet text\u2026"
            className="flex-1 bg-transparent font-mono text-base md:text-lg text-paper placeholder:text-paper-dim/60 outline-none"
            aria-label="Search snapshots"
          />
          <span className="font-mono text-[13px] text-paper-dim shrink-0">
            {isFetching ? '\u00B7\u00B7\u00B7' : `${profiles.length} profiles`}
          </span>
        </motion.div>

        {/* Filter chips */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.75 }}
          className="mt-6 flex flex-wrap gap-2"
        >
          {CHIPS.map((chip, i) => {
            const active = activeChip === chip.label;
            return (
              <motion.button
                key={chip.label}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.4, delay: 0.8 + i * 0.06 }}
                onClick={() => {
                  setActiveChip(chip.label);
                  setSort(chip.sort);
                }}
                className={`relative px-4 py-2 font-mono text-[13px] transition-colors ${
                  active ? 'text-paper' : 'text-paper-dim hover:text-paper'
                }`}
              >
                {chip.label}
                {active && (
                  <motion.span
                    layoutId="chip-underline"
                    className="absolute inset-x-3 -bottom-0.5 h-0.5 bg-signal"
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                  />
                )}
              </motion.button>
            );
          })}
        </motion.div>
      </section>

      {/* Section 2 — Snapshot card grid */}
      <section className="mx-auto max-w-[1200px] px-6 lg:px-12 pb-24">
        {isLoading ? (
          <p className="py-16 text-center font-mono text-[13px] text-paper-dim">
            &middot;&middot;&middot; fetching records &middot;&middot;&middot;
          </p>
        ) : hasResults ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {spotlight && <SpotlightCard profile={spotlight} />}
            {gridProfiles.map((p, i) => (
              <ExploreCard key={p.id} profile={p} index={i} />
            ))}
          </div>
        ) : (
          /* Section 5 — Empty state */
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="flex flex-col items-center py-16 text-center"
          >
            <img
              src="/empty-archive.png"
              alt="An empty archive drawer"
              className="w-full max-w-[400px] opacity-90"
            />
            <h3 className="mt-8 font-display font-bold text-[28px] tracking-[-0.03em] text-paper">
              Nothing on record for that.
            </h3>
            <p className="mt-3 text-paper-dim">No public snapshot matches &ldquo;{debounced}&rdquo; yet.</p>
            <Link
              to="/import"
              className="mt-8 rounded-lg bg-signal px-6 py-3 font-semibold text-sm text-ink transition hover:brightness-110 hover:scale-[1.02] active:scale-[0.97]"
            >
              Be the first &mdash; create your snapshot &rarr;
            </Link>
          </motion.div>
        )}
      </section>

      {/* Section 3 — Stats interlude */}
      <StatsBand />

      {/* Section 4 — Recently minted live feed */}
      <div className="pt-24">
        <RecentFeed />
      </div>

      {/* Section 6 — Machine-readability footnote */}
      <section className="mx-auto max-w-[1200px] px-6 lg:px-12 pb-20 text-center">
        <p className="font-mono text-xs text-paper-dim">
          crawlers welcome &middot;{' '}
          <a href="/sitemap.xml" className="underline-offset-4 hover:text-signal hover:underline transition-colors">
            sitemap.xml
          </a>{' '}
          &middot;{' '}
          <a href="/llms.txt" className="underline-offset-4 hover:text-signal hover:underline transition-colors">
            llms.txt
          </a>{' '}
          &middot; all profiles are server-rendered public HTML
        </p>
      </section>
    </div>
  );
}

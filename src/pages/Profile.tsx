import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpDown, Search } from 'lucide-react';
import { trpc } from '@/providers/trpc';
import { useAuth } from '@/hooks/useAuth';
import ShutterFlash from '@/components/profile/ShutterFlash';
import ProvenanceBlock from '@/components/profile/ProvenanceBlock';
import HistoryTimeline from '@/components/profile/HistoryTimeline';
import AiMarkdownView from '@/components/profile/AiMarkdownView';

const PAGE_SIZE = 30;
const fmtIso = (d: Date | string) => new Date(d).toISOString().replace(/\.\d{3}Z$/, 'Z');
const fmtDay = (d: Date | string | null) => (d ? new Date(d).toISOString().slice(0, 10) : 'undated');
const shortHash = (h: string) => (h.length > 12 ? `${h.slice(0, 6)}…${h.slice(-4)}` : h);
const compact = (n: number) =>
  n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k` : String(n);

export default function Profile() {
  const { handle: rawHandle = '' } = useParams();
  const handle = rawHandle.replace(/^@/, '');
  const { user } = useAuth();

  const { data, isLoading } = trpc.snapshots.profileByHandle.useQuery(
    { handle },
    { enabled: handle.length > 0, retry: false },
  );

  if (isLoading) return <ProfileSkeleton />;
  if (!data) return <ProfileNotFound handle={handle} />;
  return <ProfileView handle={handle} data={data} isOwner={!!user && user.id === data.profile.ownerId} />;
}

type ProfileData = NonNullable<ReturnType<typeof useProfileData>>;
function useProfileData() {
  return trpc.snapshots.profileByHandle.useQuery({ handle: '' }, { enabled: false }).data;
}

/* ── Main view ─────────────────────────────────────────────────────── */

function ProfileView({
  handle,
  data,
  isOwner,
}: {
  handle: string;
  data: ProfileData;
  isOwner: boolean;
}) {
  const { profile, snapshot, tweets, snapshots } = data;
  const [searchParams] = useSearchParams();

  const [query, setQuery] = useState('');
  const [newestFirst, setNewestFirst] = useState(true);
  const [year, setYear] = useState<number | null>(null);
  const [aiView, setAiView] = useState(false);
  const [visible, setVisible] = useState(PAGE_SIZE);

  const years = useMemo(() => {
    const set = new Set<number>();
    for (const t of tweets) if (t.tweetedAt) set.add(new Date(t.tweetedAt).getUTCFullYear());
    return [...set].sort((a, b) => a - b);
  }, [tweets]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = tweets.filter((t) => {
      if (year !== null) {
        if (!t.tweetedAt || new Date(t.tweetedAt).getUTCFullYear() !== year) return false;
      }
      if (q && !t.text.toLowerCase().includes(q)) return false;
      return true;
    });
    list.sort((a, b) => {
      const ta = a.tweetedAt ? new Date(a.tweetedAt).getTime() : 0;
      const tb = b.tweetedAt ? new Date(b.tweetedAt).getTime() : 0;
      return newestFirst ? tb - ta : ta - tb;
    });
    return list;
  }, [tweets, query, year, newestFirst]);

  useEffect(() => setVisible(PAGE_SIZE), [query, year, newestFirst]);

  const sentinelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const io = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting) setVisible((v) => Math.min(v + PAGE_SIZE, filtered.length));
    });
    io.observe(el);
    return () => io.disconnect();
  }, [filtered.length]);

  const range = useMemo(() => {
    const ts = tweets
      .map((t) => (t.tweetedAt ? new Date(t.tweetedAt).getTime() : null))
      .filter((v): v is number => v !== null);
    if (ts.length === 0) return '—';
    const f = (ms: number) =>
      new Date(ms).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
    return `${f(Math.min(...ts))} — ${f(Math.max(...ts))}`;
  }, [tweets]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.max(1, Math.min(pageCount, Number(searchParams.get('page') ?? 1) || 1));

  const shown = filtered.slice(0, visible);
  const hash = snapshot?.contentHash ?? '';
  const initial = (profile.displayName ?? profile.handle).charAt(0).toUpperCase();

  return (
    <div className="mx-auto max-w-[1200px] px-6 lg:px-12 pb-24">
      <ShutterFlash />

      {/* Owner chip */}
      {isOwner && (
        <p className="mt-8 inline-flex items-center gap-2 rounded border border-amber/40 bg-amber/10 px-3 py-1.5 font-mono text-xs text-amber">
          ● you own this profile — read-only view
        </p>
      )}

      {/* ── Section 1 · Certificate header ─────────────────────────── */}
      <motion.section
        aria-label="Snapshot certificate"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="relative mt-10 bg-ink-raised border border-ink-line rounded-lg p-8 lg:p-12"
      >
        {/* static viewfinder corner ticks — this page IS the snapshot */}
        <CornerTicks />

        {/* top row */}
        <div className="flex flex-wrap items-center justify-between gap-3 font-mono text-xs text-paper-dim">
          <span className="tracking-[0.2em]">PUBLIC RECORD</span>
          <span className="hidden md:inline text-signal/90">
            ✓ indexable · canonical: snapshot.app/u/{profile.handle} · readable by humans &amp; machines
          </span>
          {snapshot && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-signal px-3 py-1 font-mono text-xs font-medium text-ink">
              ✓ SNAPSHOT #{snapshot.snapshotNumber}
            </span>
          )}
        </div>
        {/* mobile indexable banner */}
        <p className="md:hidden mt-3 font-mono text-[11px] text-signal/90">
          ✓ indexable · canonical · readable by humans &amp; machines
        </p>

        {/* main row */}
        <div className="mt-10 flex flex-col lg:flex-row lg:items-start gap-8 lg:gap-12">
          <div className="flex items-start gap-6 flex-1 min-w-0">
            <div className="w-24 h-24 shrink-0 rounded-lg bg-signal-dim border border-ink-line flex items-center justify-center font-display font-bold text-4xl text-signal">
              {initial}
            </div>
            <motion.div
              className="min-w-0"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            >
              <h1 className="font-mono font-medium text-[32px] text-paper break-all">@{profile.handle}</h1>
              {profile.displayName && (
                <p className="mt-1 text-xl text-paper-dim">{profile.displayName}</p>
              )}
              {profile.bio && <p className="mt-3 max-w-[480px] text-base text-paper-dim leading-relaxed">{profile.bio}</p>}
            </motion.div>
          </div>

          {snapshot && (
            <ProvenanceBlock
              fullHash={hash}
              rows={[
                { label: 'minted', value: fmtIso(snapshot.createdAt) },
                { label: 'tweets', value: snapshot.tweetCount.toLocaleString() },
                { label: 'range', value: range },
                { label: 'sha256', value: shortHash(hash) },
              ]}
            />
          )}
        </div>
      </motion.section>

      {/* ── Section 2 · History timeline ───────────────────────────── */}
      {snapshots.length > 0 && (
        <HistoryTimeline
          handle={profile.handle}
          snapshots={snapshots}
          currentNumber={snapshot?.snapshotNumber ?? 0}
        />
      )}

      {/* ── Section 3 · Controls toolbar ───────────────────────────── */}
      <div className="sticky top-16 z-30 mt-16 -mx-2 px-2">
        <div className="flex flex-wrap items-center gap-4 border-y border-ink-line bg-ink/90 backdrop-blur-md px-4 py-3">
          <label className="flex items-center gap-2 flex-1 min-w-[220px]">
            <Search size={14} className="text-paper-dim shrink-0" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`search these ${snapshot ? snapshot.tweetCount.toLocaleString() : tweets.length.toLocaleString()} tweets…`}
              className="w-full bg-transparent font-mono text-[13px] text-paper placeholder:text-paper-dim/60 outline-none"
            />
            {query && (
              <span className="font-mono text-[11px] text-signal whitespace-nowrap">
                {filtered.length.toLocaleString()} match{filtered.length === 1 ? '' : 'es'}
              </span>
            )}
          </label>

          <button
            onClick={() => setNewestFirst((v) => !v)}
            className="inline-flex items-center gap-1.5 font-mono text-[13px] text-paper-dim hover:text-signal transition-colors"
          >
            <ArrowUpDown size={13} />
            {newestFirst ? 'Newest' : 'Oldest'}
          </button>

          {years.length > 1 && (
            <div className="flex items-center gap-1.5 flex-wrap">
              {years.map((y) => (
                <button
                  key={y}
                  onClick={() => setYear((v) => (v === y ? null : y))}
                  className={`rounded border px-2 py-0.5 font-mono text-xs transition-colors ${
                    year === y
                      ? 'border-signal text-signal'
                      : 'border-ink-line text-paper-dim hover:text-paper'
                  }`}
                >
                  {y}
                </button>
              ))}
            </div>
          )}

          <button
            onClick={() => setAiView((v) => !v)}
            aria-pressed={aiView}
            className={`ml-auto rounded border px-3 py-1.5 font-mono text-xs transition-colors ${
              aiView
                ? 'border-signal bg-signal/10 text-signal'
                : 'border-ink-line text-paper-dim hover:border-signal hover:text-signal'
            }`}
          >
            {aiView ? '✓ AI view' : 'View as AI sees it'}
          </button>
        </div>
      </div>

      {/* ── Section 4 · Tweet ledger / AI view ─────────────────────── */}
      <section aria-label="Tweet ledger" className="mx-auto mt-10 max-w-[860px]">
        <AnimatePresence mode="wait">
          {aiView ? (
            <motion.div
              key="ai"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <AiMarkdownView
                handle={profile.handle}
                displayName={profile.displayName}
                bio={profile.bio}
                snapshotNumber={snapshot?.snapshotNumber ?? null}
                contentHash={snapshot?.contentHash ?? null}
                mintedAt={snapshot?.createdAt ?? null}
                tweets={filtered.map((t) => ({
                  text: t.text,
                  tweetedAt: t.tweetedAt,
                  likeCount: t.likeCount,
                  retweetCount: t.retweetCount,
                }))}
              />
            </motion.div>
          ) : (
            <motion.div
              key="ledger"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              {tweets.length === 0 ? (
                <EmptyLedger />
              ) : filtered.length === 0 ? (
                <p className="border-y border-ink-line py-16 text-center font-mono text-sm text-paper-dim">
                  no tweets match this filter — <button onClick={() => { setQuery(''); setYear(null); }} className="text-signal hover:underline">clear filters</button>
                </p>
              ) : (
                <>
                  <ol className="border-t border-ink-line">
                    {shown.map((t, i) => (
                      <LedgerRow
                        key={t.id}
                        tweet={t}
                        index={filtered.length - i}
                        animate={i < 10}
                        animIndex={i}
                      />
                    ))}
                  </ol>

                  {/* infinite scroll sentinel + loading marker */}
                  {visible < filtered.length && (
                    <div ref={sentinelRef} className="py-8 text-center font-mono text-xs text-paper-dim">
                      ··· retrieving ledger entries ···
                    </div>
                  )}

                  {/* numbered page links for crawlability */}
                  {pageCount > 1 && (
                    <nav aria-label="Ledger pages" className="mt-6 flex items-center justify-center gap-2 font-mono text-xs text-paper-dim">
                      {Array.from({ length: pageCount }, (_, i) => i + 1).map((p) => (
                        <Link
                          key={p}
                          to={`/u/${profile.handle}?page=${p}`}
                          onClick={(e) => {
                            e.preventDefault();
                            setVisible(p * PAGE_SIZE);
                          }}
                          className={`rounded border px-2 py-1 transition-colors ${
                            p === currentPage
                              ? 'border-signal text-signal'
                              : 'border-ink-line hover:text-paper'
                          }`}
                        >
                          {p}
                        </Link>
                      ))}
                    </nav>
                  )}
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* ── Section 5 · Footer strip ───────────────────────────────── */}
      {snapshot && (
        <div className="mt-20 border-y border-ink-line py-5 text-center">
          <p className="font-mono text-xs text-paper-dim">
            Snapshot #{snapshot.snapshotNumber} of @{profile.handle} · minted {fmtIso(snapshot.createdAt)} ·
            immutable · verify hash: <span className="text-paper">{shortHash(hash)}</span>
          </p>
          <Link
            to="/import"
            className="mt-3 inline-block font-mono text-[13px] text-signal transition-transform hover:translate-x-1"
          >
            Claim your own profile →
          </Link>
        </div>
      )}
    </div>
  );
}

/* ── Pieces ────────────────────────────────────────────────────────── */

function CornerTicks() {
  const base = 'absolute w-2 h-2 border-signal pointer-events-none';
  return (
    <>
      <span aria-hidden className={`${base} top-0 left-0 border-t-[1.5px] border-l-[1.5px]`} />
      <span aria-hidden className={`${base} top-0 right-0 border-t-[1.5px] border-r-[1.5px]`} />
      <span aria-hidden className={`${base} bottom-0 left-0 border-b-[1.5px] border-l-[1.5px]`} />
      <span aria-hidden className={`${base} bottom-0 right-0 border-b-[1.5px] border-r-[1.5px]`} />
    </>
  );
}

type Tweet = ProfileData['tweets'][number];

function LedgerRow({ tweet, index, animate, animIndex }: { tweet: Tweet; index: number; animate: boolean; animIndex: number }) {
  return (
    <motion.li
      layout="position"
      initial={animate ? { opacity: 0, y: 24 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={animate ? { delay: animIndex * 0.05, duration: 0.45, ease: [0.16, 1, 0.3, 1] } : { duration: 0.15 }}
      className="group flex items-start gap-6 border-b border-ink-line py-5 px-3 -mx-3 transition-colors duration-150 hover:bg-ink-raised"
    >
      <div className="w-20 shrink-0 pt-0.5 text-right">
        <p className="font-mono text-xs text-paper-dim/60 transition-transform duration-150 group-hover:translate-x-0.5">
          {index.toLocaleString()}
        </p>
        <p className="mt-1 font-mono text-xs text-paper-dim transition-colors duration-150 group-hover:text-signal">
          {fmtDay(tweet.tweetedAt)}
        </p>
      </div>
      <p className="flex-1 min-w-0 text-base leading-relaxed text-paper whitespace-pre-wrap break-words">
        {tweet.text}
      </p>
      <div className="shrink-0 text-right">
        <p className="font-mono text-xs text-paper-dim">
          ♥ {compact(tweet.likeCount)} ↻ {compact(tweet.retweetCount)}
        </p>
        <p className="mt-1 font-mono text-[10px] text-paper-dim/50">recorded at mint</p>
      </div>
    </motion.li>
  );
}

function EmptyLedger() {
  return (
    <div className="border-y border-ink-line py-16 text-center">
      <img src="/empty-archive.png" alt="An empty archive drawer" className="mx-auto w-64 opacity-90" />
      <p className="mt-6 font-mono text-sm text-paper-dim">No tweets in this snapshot yet.</p>
      <Link
        to="/import"
        className="mt-6 inline-block rounded-lg border border-ink-line px-5 py-2.5 font-mono text-sm text-paper transition-colors hover:border-signal hover:text-signal"
      >
        Mint a new snapshot
      </Link>
    </div>
  );
}

function ProfileNotFound({ handle }: { handle: string }) {
  return (
    <div className="mx-auto max-w-[720px] px-6 py-28 text-center">
      <img src="/empty-archive.png" alt="An empty archive drawer" className="mx-auto w-72 opacity-90" />
      <h1 className="mt-10 font-display font-bold text-4xl tracking-[-0.03em] text-paper">
        No archive for <span className="font-mono font-medium">@{handle}</span>
      </h1>
      <p className="mt-4 font-mono text-sm text-paper-dim">
        this handle has not been snapshotted yet — the record is waiting to be written.
      </p>
      <Link
        to="/import"
        className="mt-8 inline-block rounded-lg bg-signal px-6 py-3 font-semibold text-sm text-ink transition hover:brightness-110 hover:scale-[1.02] active:scale-[0.97]"
      >
        Create the first snapshot
      </Link>
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <div className="mx-auto max-w-[1200px] px-6 lg:px-12 pb-24">
      <div className="mt-10 animate-pulse rounded-lg border border-ink-line bg-ink-raised p-12">
        <div className="h-4 w-48 rounded bg-ink-line" />
        <div className="mt-10 flex gap-6">
          <div className="h-24 w-24 rounded-lg bg-ink-line" />
          <div className="flex-1 space-y-3">
            <div className="h-8 w-56 rounded bg-ink-line" />
            <div className="h-4 w-40 rounded bg-ink-line" />
            <div className="h-4 w-80 rounded bg-ink-line" />
          </div>
        </div>
      </div>
      <p className="mt-12 text-center font-mono text-xs text-paper-dim">··· retrieving public record ···</p>
    </div>
  );
}

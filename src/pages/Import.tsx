import { useState } from 'react';
import { Link } from 'react-router';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { trpc } from '@/providers/trpc';
import { useAuth } from '@/hooks/useAuth';
import StepVerify from '@/components/import/StepVerify';
import StepImport from '@/components/import/StepImport';
import StepMint from '@/components/import/StepMint';
import { HANDLE_RE } from '@/components/import/parse';
import type { ParsedTweet } from '@/components/import/parse';

const STEPS = [
  { n: '01', label: 'VERIFY' },
  { n: '02', label: 'IMPORT' },
  { n: '03', label: 'MINT' },
];

const FAQ = [
  {
    q: 'Is my data safe?',
    a: 'Your export file is parsed entirely in your browser — the raw file never leaves your machine. Only the tweets you review and approve are sent when you mint.',
  },
  {
    q: 'Can I update a snapshot?',
    a: 'No — mint a new one. History is the point: every snapshot is numbered, timestamped and preserved so changes over time stay visible.',
  },
  {
    q: 'Can I delete everything?',
    a: 'Yes, anytime. One click and your profile and all its snapshots are gone within 24 hours, including caches.',
  },
];

export default function Import() {
  const [step, setStep] = useState(0);
  const [handle, setHandle] = useState('');
  const [tweets, setTweets] = useState<ParsedTweet[]>([]);
  const [source, setSource] = useState<'export' | 'manual'>('export');
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [note, setNote] = useState('');

  const stats = trpc.snapshots.stats.useQuery(undefined, { staleTime: 60_000 });
  const { user } = useAuth();
  const xConnection = trpc.auth.hasXConnection.useQuery(undefined, { enabled: !!user });
  const syncFromX = trpc.snapshots.syncFromX.useMutation();
  const [syncResult, setSyncResult] = useState<{
    synced: boolean;
    tweetCount: number;
    snapshotNumber?: number;
    handle?: string;
    error?: string;
  } | null>(null);

  const handleValid = HANDLE_RE.test(handle.trim()) && handle.replace(/^@/, '').length > 0;
  const canNext = step === 0 ? handleValid : step === 1 ? tweets.length > 0 : false;

  return (
    <div className="mx-auto max-w-[1200px] px-6 lg:px-12 pb-28">
      {/* ── Section 1: header ─────────────────────────── */}
      <header className="max-w-[760px] pt-40 pb-20">
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6 }}
          className="ledger-caption mb-8"
        >
          — Import
        </motion.p>
        <h1 className="font-display font-bold text-[36px] md:text-[56px] leading-[1.05] tracking-[-0.03em] text-paper">
          {'From export to eternity.'.split(' ').map((w, i) => (
            <motion.span
              key={i}
              initial={{ opacity: 0, y: 32 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 + i * 0.08, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              className="inline-block mr-[0.28em]"
            >
              {w}
            </motion.span>
          ))}
        </h1>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5, duration: 0.6 }}
          className="mt-5 text-[17px] leading-[1.65] text-paper-dim"
        >
          Three steps, about five minutes. Your archive is parsed locally in your browser
          first — you review everything before anything is published.
        </motion.p>
        {stats.data && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.7 }}
            className="mt-6 font-mono text-xs text-paper-dim"
          >
            live on the ledger —{' '}
            <span className="text-signal">{stats.data.profileCount.toLocaleString()}</span> profiles ·{' '}
            <span className="text-signal">{stats.data.tweetCount.toLocaleString()}</span> tweets ·{' '}
            <span className="text-signal">{stats.data.snapshotCount.toLocaleString()}</span> snapshots
          </motion.p>
        )}
      </header>

      {/* ── Section 1b: sync directly from X ──────────── */}
      {user && xConnection.data?.connected && (
        <motion.section
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-16 max-w-[760px] rounded-xl border border-ink-line bg-ink-raised p-6 md:p-8"
        >
          <p className="ledger-caption mb-3">— Signed in with X</p>
          <h2 className="font-display font-bold text-[22px] text-paper">
            Skip the export — sync straight from X.
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-paper-dim">
            We&apos;ll pull your latest tweets through the X API and mint a fresh snapshot
            under your handle.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-4">
            <button
              onClick={() => {
                setSyncResult(null);
                syncFromX.mutate(undefined, { onSuccess: setSyncResult });
              }}
              disabled={syncFromX.isPending}
              className="rounded-lg bg-signal px-6 py-2.5 text-sm font-semibold text-ink transition hover:brightness-110 hover:scale-[1.02] active:scale-[0.97] disabled:opacity-40 disabled:hover:scale-100"
            >
              {syncFromX.isPending ? 'Syncing from X…' : 'Sync from X →'}
            </button>
            {syncResult?.synced && (
              <p className="font-mono text-xs text-signal">
                ✓ snapshot #{syncResult.snapshotNumber} minted —{' '}
                {syncResult.tweetCount.toLocaleString()} tweets
                {syncResult.handle && (
                  <>
                    {' · '}
                    <Link to={`/u/${syncResult.handle}`} className="underline hover:text-paper">
                      view /u/{syncResult.handle}
                    </Link>
                  </>
                )}
              </p>
            )}
            {syncResult && !syncResult.synced && (
              <p className="font-mono text-xs text-amber">
                ✗ {syncResult.error ?? 'sync failed'}
              </p>
            )}
          </div>
        </motion.section>
      )}

      {/* ── Section 2: stepper ────────────────────────── */}
      <section className="grid gap-10 lg:grid-cols-[320px_1fr]">
        {/* Rail */}
        <div className="lg:sticky lg:top-28 self-start">
          {/* mobile progress bar */}
          <div className="lg:hidden mb-8">
            <div className="flex justify-between font-mono text-xs text-paper-dim mb-2">
              {STEPS.map((s, i) => (
                <span key={s.n} className={i <= step ? 'text-signal' : ''}>
                  {s.n} {s.label}
                </span>
              ))}
            </div>
            <div className="h-px bg-ink-line">
              <motion.div
                className="h-px bg-signal"
                animate={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
                transition={{ type: 'spring', stiffness: 120, damping: 20 }}
              />
            </div>
          </div>
          {/* desktop vertical rail */}
          <ol className="hidden lg:block relative pl-6 space-y-10">
            <div className="absolute left-[5px] top-1 bottom-1 w-px bg-ink-line" />
            <motion.div
              className="absolute left-[5px] top-1 w-px bg-signal origin-top"
              animate={{ height: `${(step / (STEPS.length - 1)) * 100}%` }}
              transition={{ type: 'spring', stiffness: 120, damping: 22 }}
              style={{ maxHeight: 'calc(100% - 8px)' }}
            />
            {STEPS.map((s, i) => (
              <li key={s.n} className="relative">
                <span
                  className={`absolute -left-6 top-1 h-[11px] w-[11px] rounded-full border-2 transition-colors ${
                    i < step
                      ? 'bg-signal border-signal'
                      : i === step
                        ? 'bg-ink border-signal'
                        : 'bg-ink border-ink-line'
                  }`}
                />
                <button
                  onClick={() => i < step && setStep(i)}
                  disabled={i >= step}
                  className={`font-mono text-sm text-left transition-colors ${
                    i === step ? 'text-paper' : i < step ? 'text-paper-dim hover:text-paper' : 'text-paper-dim/50'
                  }`}
                >
                  {s.n} <span className={i === step ? 'text-signal' : ''}>{s.label}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>

        {/* Panel */}
        <div className="viewfinder rounded-xl border border-ink-line bg-ink-raised p-6 md:p-8 min-h-[420px]">
          <span className="viewfinder-inner absolute inset-0 pointer-events-none" />
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.3, ease: [0.33, 1, 0.68, 1] }}
            >
              {step === 0 && <StepVerify handle={handle} setHandle={setHandle} />}
              {step === 1 && (
                <StepImport tweets={tweets} setTweets={setTweets} source={source} setSource={setSource} />
              )}
              {step === 2 && (
                <StepMint
                  handle={handle}
                  tweets={tweets}
                  source={source}
                  displayName={displayName}
                  setDisplayName={setDisplayName}
                  bio={bio}
                  setBio={setBio}
                  note={note}
                  setNote={setNote}
                />
              )}
            </motion.div>
          </AnimatePresence>

          {step < 2 && (
            <div className="mt-10 flex items-center justify-between border-t border-ink-line pt-6">
              <button
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                disabled={step === 0}
                className="font-mono text-xs text-paper-dim transition-colors hover:text-paper disabled:opacity-0"
              >
                ← back
              </button>
              <button
                onClick={() => canNext && setStep((s) => s + 1)}
                disabled={!canNext}
                className="rounded-lg bg-signal px-6 py-2.5 text-sm font-semibold text-ink transition hover:brightness-110 hover:scale-[1.02] active:scale-[0.97] disabled:opacity-40 disabled:hover:scale-100"
              >
                {step === 0 ? 'Continue →' : `Review ${tweets.length.toLocaleString()} tweets →`}
              </button>
            </div>
          )}
        </div>
      </section>

      {/* ── Section 3: explainer strip ────────────────── */}
      <section className="mt-32">
        <p className="ledger-caption mb-12">— Good to know</p>
        <div className="grid gap-12 md:grid-cols-2">
          {[
            {
              h: 'We never touch X’s servers.',
              p: 'Scraping violates X’s terms and breaks constantly. Your official export is complete, legal, and yours — it contains every tweet you’ve ever written.',
            },
            {
              h: 'Manual paste works too.',
              p: 'Only care about a handful of posts? Paste them line by line. A snapshot of 10 tweets is as valid as one of 10,000.',
            },
          ].map((c, i) => (
            <motion.div
              key={c.h}
              initial={{ opacity: 0, y: 32 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-80px' }}
              transition={{ delay: i * 0.15, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            >
              <h3 className="font-display font-bold text-[22px] text-paper">{c.h}</h3>
              <p className="mt-3 text-base leading-relaxed text-paper-dim">{c.p}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── Section 4: mini FAQ ───────────────────────── */}
      <section className="mt-32 max-w-[760px]">
        <p className="ledger-caption mb-12">— Questions</p>
        <Accordion type="single" collapsible className="space-y-3">
          {FAQ.map((f, i) => (
            <motion.div
              key={f.q}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1, duration: 0.5 }}
            >
              <AccordionItem value={`q${i}`} className="rounded-lg border border-ink-line bg-ink-raised px-5">
                <AccordionTrigger className="text-left text-paper hover:no-underline py-4">
                  <span className="flex items-baseline gap-4">
                    <span className="font-mono text-xs text-signal">Q{i + 1}</span>
                    <span>{f.q}</span>
                  </span>
                </AccordionTrigger>
                <AccordionContent className="text-paper-dim leading-relaxed pb-5 pl-10">
                  {f.a}
                </AccordionContent>
              </AccordionItem>
            </motion.div>
          ))}
        </Accordion>
        <Link
          to="/about#faq"
          className="group mt-8 inline-flex items-center gap-2 font-mono text-sm text-paper-dim transition-colors hover:text-signal"
        >
          Full FAQ
          <span className="transition-transform group-hover:translate-x-1">→</span>
        </Link>
      </section>
    </div>
  );
}

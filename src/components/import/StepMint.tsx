import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Copy, ArrowRight } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { trpc } from '@/providers/trpc';
import { useAuth } from '@/hooks/useAuth';
import { LOGIN_PATH } from '@/const';
import { dateRange, fmtMonth, normalizeHandle } from './parse';
import type { ParsedTweet } from './parse';

interface Props {
  handle: string;
  tweets: ParsedTweet[];
  source: 'export' | 'manual';
  displayName: string;
  setDisplayName: (v: string) => void;
  bio: string;
  setBio: (v: string) => void;
  note: string;
  setNote: (v: string) => void;
}

type MintState =
  | { phase: 'idle' }
  | { phase: 'minting' }
  | { phase: 'error'; message: string }
  | { phase: 'done'; snapshotNumber: number; contentHash: string; handle: string; mintedAt: Date };

export default function StepMint(props: Props) {
  const { handle, tweets, source, displayName, setDisplayName, bio, setBio, note, setNote } = props;
  const { isAuthenticated } = useAuth();
  const [state, setState] = useState<MintState>({ phase: 'idle' });
  const [publicIndexable, setPublicIndexable] = useState(true);
  const [includeMedia, setIncludeMedia] = useState(true);
  const [showCounts, setShowCounts] = useState(true);
  const [copied, setCopied] = useState(false);
  const [flash, setFlash] = useState(false);

  const clean = normalizeHandle(handle.trim());
  const { min, max } = useMemo(() => dateRange(tweets), [tweets]);
  const initial = (displayName.trim() || clean || '?').charAt(0).toUpperCase();

  const utils = trpc.useUtils();
  const mint = trpc.snapshots.mint.useMutation({
    onSuccess: (res) => {
      setFlash(true);
      setTimeout(() => setFlash(false), 140);
      setState({
        phase: 'done',
        snapshotNumber: res.snapshotNumber,
        contentHash: res.contentHash,
        handle: res.profile.handle,
        mintedAt: new Date(),
      });
      void utils.snapshots.stats.invalidate();
      void utils.snapshots.profileByHandle.invalidate();
    },
    onError: (err) => setState({ phase: 'error', message: err.message }),
  });

  const doMint = () => {
    setState({ phase: 'minting' });
    const prepared = tweets.slice(0, 50000).map((t) => ({
      tweetId: t.tweetId,
      text: includeMedia ? t.text : t.text.replace(/https?:\/\/t\.co\/\S+/g, '').trim(),
      tweetedAt: t.tweetedAt,
      likeCount: showCounts ? t.likeCount : undefined,
      retweetCount: showCounts ? t.retweetCount : undefined,
    }));
    mint.mutate({
      handle: clean,
      displayName: displayName.trim() || undefined,
      bio: bio.trim() || undefined,
      source,
      note: note.trim() || undefined,
      tweets: prepared,
    });
  };

  if (state.phase === 'done') {
    const url = `/u/${state.handle}`;
    const fullUrl = `${window.location.origin}${url}`;
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 22 }}
        className="relative text-center py-6"
      >
        <AnimatePresence>
          {flash && (
            <motion.div
              initial={{ opacity: 0.08 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 0.12 }}
              className="fixed inset-0 z-[60] bg-white pointer-events-none"
            />
          )}
        </AnimatePresence>
        <motion.div
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 300, damping: 18, delay: 0.05 }}
          className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-signal-dim"
        >
          <Check size={26} className="text-signal" />
        </motion.div>
        <p className="mt-5 font-mono text-sm tracking-[0.2em] text-signal">
          ✓ SNAPSHOT #{state.snapshotNumber} MINTED
        </p>
        <p className="mt-4 font-mono text-xs text-paper-dim break-all px-4">
          sha256 {state.contentHash.slice(0, 12)}…{state.contentHash.slice(-8)}
        </p>
        <p className="mt-1 font-mono text-xs text-paper-dim">{state.mintedAt.toISOString()}</p>
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            to={url}
            className="inline-flex items-center gap-2 rounded-lg bg-signal px-5 py-2.5 text-sm font-semibold text-ink transition hover:brightness-110 hover:scale-[1.02] active:scale-[0.97]"
          >
            View your public page <ArrowRight size={16} />
          </Link>
          <button
            onClick={() => {
              void navigator.clipboard.writeText(fullUrl);
              setCopied(true);
              setTimeout(() => setCopied(false), 1600);
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-ink-line px-5 py-2.5 text-sm text-paper transition-colors hover:border-signal hover:text-signal"
          >
            <Copy size={15} /> {copied ? 'Copied ✓' : 'Copy link'}
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="space-y-7">
      {/* Public header preview */}
      <div className="rounded-lg border border-ink-line bg-ink p-5 flex items-center gap-4">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-signal-dim font-display text-2xl font-bold text-signal">
          {initial}
        </div>
        <div className="min-w-0">
          <p className="font-display font-bold text-lg text-paper truncate">
            {displayName.trim() || `@${clean}`}
          </p>
          <p className="font-mono text-xs text-paper-dim">
            @{clean} · {tweets.length.toLocaleString()} tweets
            {min && max && ` · ${fmtMonth(min)} – ${fmtMonth(max)}`}
          </p>
        </div>
      </div>

      {/* Optional fields */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="font-mono text-xs tracking-[0.2em] uppercase text-paper-dim">Display name (optional)</label>
          <input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            maxLength={100}
            className="mt-2 w-full rounded-lg border border-ink-line bg-ink px-3 py-2.5 text-sm text-paper focus:border-signal focus:outline-none"
          />
        </div>
        <div>
          <label className="font-mono text-xs tracking-[0.2em] uppercase text-paper-dim">Snapshot note (optional)</label>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={255}
            placeholder="e.g. pre-deactivation archive"
            className="mt-2 w-full rounded-lg border border-ink-line bg-ink px-3 py-2.5 text-sm text-paper placeholder:text-paper-dim/50 focus:border-signal focus:outline-none"
          />
        </div>
      </div>
      <div>
        <label className="font-mono text-xs tracking-[0.2em] uppercase text-paper-dim">Bio (optional)</label>
        <textarea
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          maxLength={2000}
          rows={2}
          className="mt-2 w-full rounded-lg border border-ink-line bg-ink px-3 py-2.5 text-sm text-paper focus:border-signal focus:outline-none resize-y"
        />
      </div>

      {/* Toggles */}
      <div className="space-y-3">
        {(
          [
            { label: 'Public & indexable', desc: 'Google and AI crawlers can read this page', v: publicIndexable, set: setPublicIndexable },
            { label: 'Include media links', desc: 'keep t.co URLs in tweet text', v: includeMedia, set: setIncludeMedia },
            { label: 'Show like/RT counts', desc: 'engagement numbers as recorded at export time', v: showCounts, set: setShowCounts },
          ] as const
        ).map((o) => (
          <div key={o.label} className="flex items-center justify-between gap-4 rounded-lg border border-ink-line px-4 py-3">
            <div>
              <p className="text-sm text-paper">{o.label}</p>
              <p className="font-mono text-xs text-paper-dim">{o.desc}</p>
            </div>
            <Switch checked={o.v} onCheckedChange={o.set} />
          </div>
        ))}
        {!publicIndexable && (
          <p className="font-mono text-xs text-amber">
            note: snapshots are public records — this toggle is advisory only.
          </p>
        )}
      </div>

      {state.phase === 'error' && (
        <p className="rounded-lg border border-redact/40 bg-redact/10 px-4 py-3 font-mono text-xs text-redact">
          mint failed: {state.message}
        </p>
      )}

      {isAuthenticated ? (
        <button
          onClick={doMint}
          disabled={state.phase === 'minting' || tweets.length === 0}
          className="relative w-full overflow-hidden rounded-lg bg-signal py-4 font-display text-lg font-bold text-ink transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
        >
          {state.phase === 'minting' ? (
            <span className="font-mono text-sm tracking-[0.2em]">MINTING…</span>
          ) : (
            'MINT SNAPSHOT'
          )}
          {state.phase === 'minting' && (
            <motion.span
              initial={{ x: '-100%' }}
              animate={{ x: '100%' }}
              transition={{ repeat: Infinity, duration: 1.1, ease: 'linear' }}
              className="absolute inset-y-0 left-0 w-1/3 bg-white/25"
            />
          )}
        </button>
      ) : (
        <div className="rounded-lg border border-ink-line p-5 text-center">
          <p className="text-sm text-paper-dim">You’re one step away — sign in to mint.</p>
          <Link
            to={LOGIN_PATH}
            className="mt-4 inline-block rounded-lg bg-signal px-6 py-2.5 text-sm font-semibold text-ink transition hover:brightness-110"
          >
            Sign in to mint
          </Link>
        </div>
      )}
    </div>
  );
}

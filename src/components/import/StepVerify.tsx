import { Link } from 'react-router';
import { Check, TriangleAlert, CircleX, KeyRound } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { LOGIN_PATH } from '@/const';
import { trpc } from '@/providers/trpc';
import { HANDLE_RE, normalizeHandle } from './parse';

interface Props {
  handle: string;
  setHandle: (h: string) => void;
}

export default function StepVerify({ handle, setHandle }: Props) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const clean = normalizeHandle(handle.trim());
  const valid = HANDLE_RE.test(handle.trim()) && clean.length > 0;

  const takenQuery = trpc.snapshots.profileByHandle.useQuery(
    { handle: clean },
    { enabled: valid, retry: false, staleTime: 30_000 },
  );
  const existing = valid ? takenQuery.data : null;
  const snapshotCount = existing?.snapshots?.length ?? 0;

  return (
    <div className="space-y-8">
      <div>
        <label htmlFor="handle" className="font-mono text-xs tracking-[0.2em] uppercase text-paper-dim">
          Your X handle
        </label>
        <div className="mt-3 flex items-center rounded-lg border border-ink-line bg-ink px-4 focus-within:border-signal transition-colors">
          <span className="font-mono text-lg text-signal select-none">@</span>
          <input
            id="handle"
            value={handle.replace(/^@/, '')}
            onChange={(e) => setHandle(e.target.value.replace(/\s/g, ''))}
            placeholder="yourhandle"
            autoComplete="off"
            spellCheck={false}
            className="w-full bg-transparent px-2 py-3.5 font-mono text-lg text-paper placeholder:text-paper-dim/50 focus:outline-none"
          />
          {valid &&
            (takenQuery.isLoading ? null : snapshotCount > 0 ? (
              <TriangleAlert size={18} className="text-amber shrink-0" />
            ) : (
              <Check size={18} className="text-signal shrink-0" />
            ))}
          {!valid && handle.trim().length > 0 && (
            <CircleX size={18} className="text-redact shrink-0" />
          )}
        </div>
        <p className="mt-3 font-mono text-xs text-paper-dim">
          your snapshot will live at{' '}
          <span className={valid ? 'text-signal' : 'text-paper-dim'}>
            snapshot.app/u/{valid ? clean : 'handle'}
          </span>
        </p>
        {!valid && handle.trim().length > 0 && (
          <p className="mt-2 font-mono text-xs text-redact">
            letters, numbers and underscores only
          </p>
        )}
        {valid && snapshotCount > 0 && (
          <p className="mt-2 font-mono text-xs text-amber">
            @{clean} already has {snapshotCount} snapshot{snapshotCount === 1 ? '' : 's'} — minting adds a new
            numbered entry to its history.
          </p>
        )}
        {valid && !takenQuery.isLoading && snapshotCount === 0 && (
          <p className="mt-2 font-mono text-xs text-signal">✓ handle available — this will be snapshot #1</p>
        )}
      </div>

      {!isLoading && !isAuthenticated && (
        <div className="rounded-lg border border-ink-line bg-ink p-5 flex items-start gap-4">
          <KeyRound size={20} className="text-paper-dim mt-0.5 shrink-0" />
          <div className="flex-1">
            <p className="text-sm text-paper font-medium">Sign in to manage your snapshots</p>
            <p className="mt-1 text-sm text-paper-dim">
              Minting requires an account so you — and only you — control your archive.
            </p>
            <Link
              to={LOGIN_PATH}
              className="mt-4 inline-block rounded-lg border border-ink-line px-4 py-2 text-sm text-paper transition-colors hover:border-signal hover:text-signal"
            >
              Sign in
            </Link>
          </div>
        </div>
      )}
      {isAuthenticated && (
        <p className="font-mono text-xs text-paper-dim">
          signed in as <span className="text-paper">{user?.name ?? user?.email ?? 'archivist'}</span> ✓
        </p>
      )}
    </div>
  );
}

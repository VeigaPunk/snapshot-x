import { memo, useEffect, useState } from 'react';

const HASH = 'a3f9…c21e';
const STAMP = '2025-01-01T00:00:00Z';

/**
 * Live demo Snapshot Card for @ada — "mints" on load and loops every 8s:
 * dashed outline → progress sweep → hash types out → timestamp stamps →
 * badge flips to signal green.
 */
function MintDemoCard() {
  const [phase, setPhase] = useState(0); // 0 outline, 1 sweep, 2 hash, 3 done
  const [hashChars, setHashChars] = useState(0);

  useEffect(() => {
    let timers: ReturnType<typeof setTimeout>[] = [];
    let interval: ReturnType<typeof setInterval> | undefined;
    const run = () => {
      setPhase(0); setHashChars(0);
      timers.push(setTimeout(() => setPhase(1), 600));
      timers.push(setTimeout(() => {
        setPhase(2);
        let i = 0;
        interval = setInterval(() => {
          i += 1;
          setHashChars(i);
          if (i >= HASH.length && interval) clearInterval(interval);
        }, 40);
      }, 1500));
      timers.push(setTimeout(() => setPhase(3), 1500 + HASH.length * 40 + 300));
    };
    const start = setTimeout(run, 1600);
    const loop = setInterval(run, 8000);
    return () => {
      clearTimeout(start); clearInterval(loop);
      timers.forEach(clearTimeout);
      if (interval) clearInterval(interval);
      timers = [];
    };
  }, []);

  return (
    <div
      className={`relative mx-auto w-full max-w-md rounded-lg border bg-ink-raised p-6 text-left transition-colors duration-500 ${
        phase === 0 ? 'border-dashed border-ink-line' : 'border-ink-line'
      }`}
    >
      {/* progress sweep */}
      <div className="absolute top-0 left-0 h-0.5 bg-signal overflow-hidden rounded-full transition-none"
        style={{
          width: phase >= 1 ? '100%' : '0%',
          transition: phase === 1 ? 'width 0.8s linear' : 'none',
          opacity: phase >= 2 ? 0 : 1,
        }}
      />
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-full border border-ink-line flex items-center justify-center font-display font-bold text-lg text-paper-dim shrink-0">
          A
        </div>
        <div>
          <p className="font-display font-bold text-lg text-paper">@ada</p>
          <p className="font-mono text-xs text-paper-dim">12,402 tweets archived</p>
        </div>
      </div>
      <div className="mt-5 space-y-1.5 font-mono text-[13px] text-paper-dim min-h-[44px]">
        <p>
          sha256:{' '}
          <span className="text-paper">{HASH.slice(0, hashChars)}</span>
          {phase === 2 && hashChars < HASH.length && (
            <span className="inline-block w-2 h-3.5 bg-signal align-middle animate-caret-blink" />
          )}
        </p>
        <p className={phase >= 3 ? 'opacity-100' : 'opacity-0'}>{STAMP}</p>
      </div>
      <div className="mt-5 h-7">
        {phase >= 3 && (
          <span className="inline-block rounded bg-signal px-3 py-1 font-mono text-xs font-medium text-ink scale-100 animate-[caret-blink_0s]">
            SNAPSHOT #1 ✓
          </span>
        )}
      </div>
    </div>
  );
}

export default memo(MintDemoCard);

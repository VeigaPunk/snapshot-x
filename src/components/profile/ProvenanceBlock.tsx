import { useEffect, useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';

export interface ProvenanceRow {
  label: string;
  value: string;
}

interface Props {
  rows: ProvenanceRow[];
  fullHash: string;
  /** ms after mount before typing starts (design: 0.3s after shutter flash) */
  startDelay?: number;
}

/**
 * Hairline-bordered mono provenance box. Rows type in line-by-line
 * (25ms/char, staggered). Hash row includes a copy button with a
 * transient "copied ✓" state.
 */
export default function ProvenanceBlock({ rows, fullHash, startDelay = 420 }: Props) {
  const [revealed, setRevealed] = useState(0);
  const [copied, setCopied] = useState(false);

  const lineMeta = useMemo(() => {
    const starts: number[] = [];
    let acc = 0;
    for (const r of rows) {
      starts.push(acc);
      acc += r.label.length + r.value.length + 10; // padding + gap between lines
    }
    return { starts, total: acc };
  }, [rows]);

  useEffect(() => {
    setRevealed(0);
    let iv: ReturnType<typeof setInterval> | undefined;
    const t0 = setTimeout(() => {
      let i = 0;
      iv = setInterval(() => {
        i += 1;
        setRevealed(i);
        if (i >= lineMeta.total && iv) clearInterval(iv);
      }, 25);
    }, startDelay);
    return () => {
      clearTimeout(t0);
      if (iv) clearInterval(iv);
    };
  }, [lineMeta.total, startDelay]);

  const copyHash = async () => {
    try {
      await navigator.clipboard.writeText(fullHash);
    } catch {
      /* clipboard unavailable — still show feedback */
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  return (
    <div className="border border-ink-line rounded-md px-5 py-4 font-mono text-[13px] leading-[2] text-paper-dim min-w-[260px]">
      {rows.map((row, i) => {
        const lineText = `${row.label.padEnd(9, ' ')}${row.value}`;
        const start = lineMeta.starts[i];
        const chars = Math.max(0, Math.min(lineText.length, revealed - start));
        const done = chars >= lineText.length;
        const active = chars > 0 && !done;
        return (
          <p key={row.label} className="whitespace-pre flex items-center gap-2">
            <span>
              <span className="text-paper-dim/70">{lineText.slice(0, Math.min(chars, 9))}</span>
              <span className="text-paper">{chars > 9 ? lineText.slice(9, chars) : ''}</span>
              {active && <span className="text-signal animate-pulse">▌</span>}
            </span>
            {row.label === 'sha256' && done && (
              <span className="relative inline-flex">
                <button
                  onClick={copyHash}
                  aria-label="Copy full content hash"
                  className="text-paper-dim hover:text-signal transition-colors"
                >
                  {copied ? <Check size={13} className="text-signal" /> : <Copy size={13} />}
                </button>
                {copied && (
                  <span className="absolute -top-6 left-1/2 -translate-x-1/2 text-[11px] text-signal whitespace-nowrap">
                    copied ✓
                  </span>
                )}
              </span>
            )}
          </p>
        );
      })}
    </div>
  );
}

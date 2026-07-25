import { useEffect, useState } from 'react';

/** Live UTC clock — "time is the product". */
export default function UtcClock({ className = '', showDot = false }: { className?: string; showDot?: boolean }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = `${now.getUTCFullYear()}-${pad(now.getUTCMonth() + 1)}-${pad(now.getUTCDate())} ${pad(now.getUTCHours())}:${pad(now.getUTCMinutes())}:${pad(now.getUTCSeconds())} UTC`;
  return (
    <span className={`font-mono text-xs text-paper-dim inline-flex items-center gap-2 ${className}`}>
      {showDot && <span className="w-1.5 h-1.5 rounded-full bg-signal animate-pulse-dot" />}
      {stamp}
    </span>
  );
}

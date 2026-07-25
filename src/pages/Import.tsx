import { FileArchive, Upload, Stamp } from 'lucide-react';

export default function Import() {
  return (
    <div className="mx-auto max-w-[1200px] px-6 lg:px-12 py-16">
      <p className="ledger-caption mb-10">— Import</p>
      <h1 className="font-display font-bold text-4xl md:text-6xl tracking-[-0.03em] text-paper">
        Mint your snapshot.
      </h1>
      <p className="mt-4 max-w-[560px] text-lg text-paper-dim">
        Upload your X data export (tweet.js) or paste tweets by hand. Parsed in your
        browser — your file never touches our servers until you say so.
      </p>
      <div className="mt-12 grid gap-6 md:grid-cols-3">
        {[
          { n: '01', t: 'EXPORT', icon: FileArchive, d: "Settings → 'Download an archive' on X. It's your legal right." },
          { n: '02', t: 'DROP', icon: Upload, d: 'Drop tweet.js here or paste tweets manually.' },
          { n: '03', t: 'MINT', icon: Stamp, d: 'Timestamped, hashed, published at snapshot.app/u/you.' },
        ].map((s) => (
          <div key={s.n} className="viewfinder rounded-lg border border-ink-line bg-ink-raised p-7">
            <span className="viewfinder-inner absolute inset-0 pointer-events-none" />
            <div className="flex items-center justify-between">
              <span className="font-mono text-sm text-paper-dim">{s.n} / <span className="text-paper">{s.t}</span></span>
              <s.icon size={22} className="text-paper-dim" />
            </div>
            <p className="mt-6 text-paper-dim leading-relaxed">{s.d}</p>
          </div>
        ))}
      </div>
      <div className="mt-12 flex h-48 items-center justify-center rounded-lg border border-dashed border-ink-line">
        <p className="font-mono text-sm text-paper-dim">drop tweet.js here — full import flow coming soon</p>
      </div>
    </div>
  );
}

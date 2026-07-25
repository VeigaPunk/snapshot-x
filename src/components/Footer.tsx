import { Link } from 'react-router';
import UtcClock from './UtcClock';

const COLS: { title: string; links: { label: string; to: string }[] }[] = [
  {
    title: 'Product',
    links: [
      { label: 'Explore', to: '/explore' },
      { label: 'Create snapshot', to: '/import' },
      { label: 'Pricing — Free', to: '/import' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'How to export your X data', to: '/import' },
      { label: 'FAQ', to: '/faq' },
      { label: 'API for AI crawlers', to: '/about' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Privacy', to: '/about' },
      { label: 'Terms', to: '/about' },
      { label: 'DMCA', to: '/about' },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="border-t border-ink-line">
      <div className="mx-auto max-w-[1200px] px-6 lg:px-12">
        <p className="font-mono text-[13px] tracking-[0.2em] text-paper-dim py-4">— EOF</p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-10 py-12">
          <div className="col-span-2 md:col-span-1">
            <Link to="/" className="font-display font-bold text-xl text-paper">
              snapshot<span className="text-signal">.</span>
            </Link>
            <p className="mt-3 text-sm text-paper-dim leading-relaxed">
              Your tweets. Your record. Forever findable.
            </p>
            <p className="mt-3 font-mono text-xs text-paper-dim/60">
              Not affiliated with X Corp.
            </p>
          </div>
          {COLS.map((col) => (
            <div key={col.title}>
              <h4 className="font-mono text-xs tracking-[0.2em] uppercase text-paper-dim mb-4">
                {col.title}
              </h4>
              <ul className="space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <Link
                      to={l.to}
                      className="text-sm text-paper transition-all duration-200 hover:text-signal hover:translate-x-1 inline-block"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 py-6 border-t border-ink-line">
          <UtcClock showDot />
          <p className="font-mono text-xs text-paper-dim">© 2025 snapshot.</p>
          <p className="font-mono text-xs text-paper-dim">Your data. Your record.</p>
        </div>
      </div>
    </footer>
  );
}

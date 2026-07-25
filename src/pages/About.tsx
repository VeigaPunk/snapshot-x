export default function About() {
  return (
    <div className="mx-auto max-w-[800px] px-6 py-16">
      <p className="ledger-caption mb-10">— About</p>
      <h1 className="font-display font-bold text-4xl md:text-6xl tracking-[-0.03em] text-paper">
        Your words are yours.
      </h1>
      <p className="mt-6 text-lg leading-relaxed text-paper-dim">
        snapshot. is a public archive for your own X/Twitter data. No scraping, no API,
        no login walls — you upload your own export, we mint an immutable, timestamped
        snapshot at a permanent public URL that Google and AI can actually read.
      </p>
      <div id="faq" className="mt-20 scroll-mt-24">
        <p className="ledger-caption mb-10">— FAQ</p>
        <div className="space-y-8">
          {[
            ['Is this affiliated with X?', 'No. snapshot. is an independent archive. Not affiliated with X Corp.'],
            ['Do you scrape X?', 'Never. We only publish data you upload yourself from your official export.'],
            ['Can I take my snapshot down?', 'Yes. It is your data — sign in and remove it anytime.'],
            ['Is it free?', 'Yes. Minting and hosting snapshots is free.'],
          ].map(([q, a]) => (
            <div key={q} className="border-b border-ink-line pb-6">
              <h3 className="font-display font-bold text-xl text-paper">{q}</h3>
              <p className="mt-2 text-paper-dim leading-relaxed">{a}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

import SnapshotCard from '@/components/SnapshotCard';

const DEMO = [
  { handle: '@ada', tweetCount: 12402, timestamp: '2025-01-01T00:00:00Z', hash: 'a3f9…c21e', snapshotNumber: 1 },
  { handle: '@maria', tweetCount: 12402, timestamp: '2025-01-03T14:22:10Z', hash: 'b71c…90dd', snapshotNumber: 4 },
  { handle: '@kaan', tweetCount: 891, timestamp: '2025-01-05T09:03:41Z', hash: 'e552…1ab0', snapshotNumber: 1 },
  { handle: '@0xada', tweetCount: 30177, timestamp: '2025-01-06T18:47:02Z', hash: 'c90e…f3a2', snapshotNumber: 2 },
  { handle: '@jonas', tweetCount: 31077, timestamp: '2025-01-08T07:15:30Z', hash: '77aa…9be4', snapshotNumber: 7 },
  { handle: '@priya', tweetCount: 5214, timestamp: '2025-01-09T21:58:12Z', hash: 'd316…44c7', snapshotNumber: 2 },
];

export default function Explore() {
  return (
    <div className="mx-auto max-w-[1200px] px-6 lg:px-12 py-16">
      <p className="ledger-caption mb-10">— Explore</p>
      <h1 className="font-display font-bold text-4xl md:text-6xl tracking-[-0.03em] text-paper">
        The public archive.
      </h1>
      <p className="mt-4 max-w-[560px] text-lg text-paper-dim">
        Every snapshot ever minted. Searchable, sortable, and readable by humans &amp; machines.
      </p>
      <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {DEMO.map((s) => (
          <SnapshotCard key={s.handle} {...s} />
        ))}
      </div>
      <p className="mt-12 font-mono text-xs text-paper-dim">
        sitemap.xml · llms.txt — this directory is meant to be crawled.
      </p>
    </div>
  );
}

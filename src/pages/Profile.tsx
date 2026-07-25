import { useParams } from 'react-router';
import SnapshotCard from '@/components/SnapshotCard';
import TweetRow from '@/components/TweetRow';

const DEMO_TWEETS = [
  { index: 1, text: 'hello world — this time on my own infrastructure.', timestamp: '2024-12-30T11:02:44Z', likes: 42, retweets: 7 },
  { index: 2, text: 'your data export is a legal right. use it.', timestamp: '2024-12-29T18:31:09Z', likes: 318, retweets: 96 },
  { index: 3, text: 'archival is not nostalgia. it is leverage.', timestamp: '2024-12-27T09:14:55Z', likes: 154, retweets: 41 },
];

export default function Profile() {
  const { handle = 'ada' } = useParams();
  return (
    <div className="mx-auto max-w-[1200px] px-6 lg:px-12 py-16">
      <p className="font-mono text-[13px] text-signal mb-10">
        ✓ indexable · canonical: snapshot.app/u/{handle} · readable by humans &amp; machines
      </p>
      <div className="grid gap-10 lg:grid-cols-[360px_1fr]">
        <SnapshotCard
          handle={`@${handle}`}
          tweetCount={12402}
          timestamp="2025-01-01T00:00:00Z"
          hash="a3f9…c21e"
          snapshotNumber={1}
        />
        <div>
          <h1 className="font-display font-bold text-4xl tracking-[-0.03em] text-paper">@{handle}</h1>
          <p className="mt-2 font-mono text-sm text-paper-dim">tweet ledger · as recorded at snapshot time</p>
          <div className="mt-8 border-t border-ink-line">
            {DEMO_TWEETS.map((t) => (
              <TweetRow key={t.index} {...t} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

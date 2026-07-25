export interface TweetRowProps {
  index: number;
  text: string;
  timestamp: string;
  likes?: number;
  retweets?: number;
  className?: string;
}

/**
 * Tweet Row — hairline-separated ledger row (not a card). Mono index,
 * tweet text, mono timestamp, stats recorded at snapshot time.
 */
export default function TweetRow({ index, text, timestamp, likes, retweets, className = '' }: TweetRowProps) {
  return (
    <div
      className={`group flex items-start gap-5 border-b border-ink-line py-4 px-3 -mx-3 transition-colors duration-150 hover:bg-ink-raised ${className}`}
    >
      <span className="font-mono text-[13px] text-paper-dim/60 w-10 shrink-0 pt-0.5 text-right">
        {String(index).padStart(4, '0')}
      </span>
      <p className="flex-1 text-base leading-relaxed text-paper min-w-0">{text}</p>
      <div className="shrink-0 text-right">
        <p className="font-mono text-[13px] text-paper-dim transition-colors duration-150 group-hover:text-signal">
          {timestamp}
        </p>
        {(likes !== undefined || retweets !== undefined) && (
          <p className="font-mono text-xs text-paper-dim/60 mt-1">
            {likes !== undefined && `♥ ${likes.toLocaleString()}`}
            {likes !== undefined && retweets !== undefined && ' · '}
            {retweets !== undefined && `↻ ${retweets.toLocaleString()}`}
          </p>
        )}
      </div>
    </div>
  );
}

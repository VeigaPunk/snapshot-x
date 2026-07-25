import { useCallback, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Upload, KeyRound, FileJson, ChevronDown } from 'lucide-react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import {
  parseExportText,
  parseManualText,
  monthHistogram,
  dateRange,
  fmtMonth,
} from './parse';
import type { ParsedTweet } from './parse';

interface Props {
  tweets: ParsedTweet[];
  setTweets: (t: ParsedTweet[]) => void;
  source: 'export' | 'manual';
  setSource: (s: 'export' | 'manual') => void;
}

function Sparkline({ tweets }: { tweets: ParsedTweet[] }) {
  const buckets = useMemo(() => monthHistogram(tweets), [tweets]);
  if (buckets.length === 0) return null;
  const max = Math.max(...buckets.map((b) => b.count));
  return (
    <div className="flex items-end gap-[3px] h-12 mt-4" aria-hidden>
      {buckets.map((b, i) => (
        <motion.div
          key={b.key}
          initial={{ height: 0 }}
          animate={{ height: `${Math.max(8, (b.count / max) * 100)}%` }}
          transition={{ delay: i * 0.03, duration: 0.4, ease: 'easeOut' }}
          title={`${b.key}: ${b.count}`}
          className={`w-2 rounded-sm ${b.count === max ? 'bg-signal' : 'bg-ink-line'}`}
        />
      ))}
    </div>
  );
}

export default function StepImport({ tweets, setTweets, source, setSource }: Props) {
  const [dragOver, setDragOver] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [parsedSoFar, setParsedSoFar] = useState(0);
  const [fileErrors, setFileErrors] = useState<string[]>([]);
  const [fileNames, setFileNames] = useState<string[]>([]);
  const [includeRetweets, setIncludeRetweets] = useState(false);
  const [manualText, setManualText] = useState('');
  const rawExportRef = useRef<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const rebuildFromRaw = useCallback(
    (raws: string[], includeRT: boolean) => {
      const all: ParsedTweet[] = [];
      const errs: string[] = [];
      for (const raw of raws) {
        try {
          all.push(...parseExportText(raw, includeRT));
        } catch (e) {
          errs.push(e instanceof Error ? e.message : 'parse error');
        }
      }
      return { all, errs };
    },
    [],
  );

  const handleFiles = useCallback(
    async (files: FileList | File[]) => {
      const list = [...files].filter((f) => /\.(js|json|txt)$/i.test(f.name));
      if (list.length === 0) {
        setFileErrors(['Please drop tweet.js / tweets.js / .json export files.']);
        return;
      }
      setParsing(true);
      setParsedSoFar(0);
      setFileErrors([]);
      const raws: string[] = [];
      const names: string[] = [];
      let running = 0;
      for (const f of list) {
        const text = await f.text();
        raws.push(text);
        names.push(f.name);
        try {
          running += parseExportText(text, includeRetweets).length;
        } catch {
          /* counted below */
        }
        setParsedSoFar(running);
        // yield so the counter visibly ticks
        await new Promise((r) => setTimeout(r, 30));
      }
      rawExportRef.current = raws;
      const { all, errs } = rebuildFromRaw(raws, includeRetweets);
      setFileNames(names);
      setFileErrors(errs);
      setTweets(all);
      setSource('export');
      setParsing(false);
    },
    [includeRetweets, rebuildFromRaw, setTweets, setSource],
  );

  const toggleRetweets = (v: boolean) => {
    setIncludeRetweets(v);
    if (source === 'export' && rawExportRef.current.length > 0) {
      const { all, errs } = rebuildFromRaw(rawExportRef.current, v);
      setFileErrors(errs);
      setTweets(all);
    }
  };

  const manualLines = useMemo(
    () => (source === 'manual' ? parseManualText(manualText) : []),
    [manualText, source],
  );
  const manualTweets = useMemo(
    () => manualLines.flatMap((l) => (l.tweet ? [l.tweet] : [])),
    [manualLines],
  );

  // keep parent state in sync for manual mode
  if (source === 'manual' && manualTweets !== tweets) {
    // deferred to avoid render-loop warnings
    queueMicrotask(() => setTweets(manualTweets));
  }

  const { min, max } = useMemo(() => dateRange(tweets), [tweets]);

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex gap-6 border-b border-ink-line" role="tablist">
        {(
          [
            { id: 'export', label: 'Upload export' },
            { id: 'manual', label: 'Paste manually' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            role="tab"
            aria-selected={source === tab.id}
            onClick={() => setSource(tab.id)}
            className={`relative pb-3 font-mono text-sm transition-colors ${
              source === tab.id ? 'text-paper' : 'text-paper-dim hover:text-paper'
            }`}
          >
            {tab.label}
            {source === tab.id && (
              <motion.span
                layoutId="import-tab-underline"
                className="absolute -bottom-px left-0 right-0 h-[2px] bg-signal"
              />
            )}
          </button>
        ))}
      </div>

      {source === 'export' ? (
        <div className="space-y-5">
          {/* Drop zone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              void handleFiles(e.dataTransfer.files);
            }}
            onClick={() => inputRef.current?.click()}
            className={`flex h-[280px] cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-[1.5px] border-dashed transition-colors ${
              dragOver ? 'border-signal bg-signal-dim/30' : 'border-ink-line bg-ink hover:border-paper-dim'
            }`}
          >
            <motion.div animate={dragOver ? { y: [0, -8, 0] } : { y: 0 }} transition={{ repeat: dragOver ? Infinity : 0, duration: 0.6 }}>
              <Upload size={30} className={dragOver ? 'text-signal' : 'text-paper-dim'} />
            </motion.div>
            <p className="text-paper">
              Drop <code className="font-mono text-signal">tweet.js</code> or{' '}
              <code className="font-mono text-signal">tweets.json</code> here
            </p>
            <p className="font-mono text-xs text-paper-dim">
              {parsing ? `parsing… ${parsedSoFar.toLocaleString()} tweets` : 'or browse files — multiple part files accepted'}
            </p>
            <input
              ref={inputRef}
              type="file"
              accept=".js,.json,.txt"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files) void handleFiles(e.target.files);
                e.target.value = '';
              }}
            />
          </div>

          <label className="flex items-center gap-2.5 font-mono text-xs text-paper-dim cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeRetweets}
              onChange={(e) => toggleRetweets(e.target.checked)}
              className="h-3.5 w-3.5 accent-[#3DFF88]"
            />
            include retweets (RT @…) — off by default
          </label>

          {fileNames.length > 0 && !parsing && (
            <div className="rounded-lg border border-ink-line bg-ink p-5">
              <div className="flex items-center gap-2 font-mono text-xs text-paper-dim">
                <FileJson size={14} className="text-signal" />
                {fileNames.join(' · ')}
              </div>
              <p className="mt-2 text-paper">
                Found <span className="font-mono font-semibold text-signal">{tweets.length.toLocaleString()} tweets</span>
                {min && max && (
                  <span className="text-paper-dim">
                    {' '}· {fmtMonth(min)} – {fmtMonth(max)}
                  </span>
                )}
              </p>
              <Sparkline tweets={tweets} />
              {fileErrors.length > 0 && (
                <p className="mt-3 font-mono text-xs text-amber">
                  {fileErrors.length} file{fileErrors.length === 1 ? '' : 's'} skipped: not recognizable tweet data
                </p>
              )}
            </div>
          )}

          <Accordion type="single" collapsible>
            <AccordionItem value="where" className="border-ink-line">
              <AccordionTrigger className="font-mono text-xs text-paper-dim hover:text-paper hover:no-underline py-3">
                <span className="flex items-center gap-2">
                  <ChevronDown size={14} className="hidden" />
                  Where do I get my export?
                </span>
              </AccordionTrigger>
              <AccordionContent>
                <ol className="space-y-2 font-mono text-xs text-paper-dim list-none">
                  <li><span className="text-signal">01</span> — X Settings → Your account</li>
                  <li><span className="text-signal">02</span> — “Download an archive of your data”</li>
                  <li><span className="text-signal">03</span> — Wait for the email, download &amp; unzip</li>
                  <li><span className="text-signal">04</span> — Find <span className="text-paper">data/tweets.js</span> (or <span className="text-paper">tweet.js</span>) and drop it above</li>
                </ol>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      ) : (
        <div className="space-y-4">
          <textarea
            value={manualText}
            onChange={(e) => setManualText(e.target.value)}
            placeholder={'2024-01-15 | your tweet text here\njust a tweet on its own line works too'}
            spellCheck={false}
            className="min-h-[200px] w-full rounded-lg border border-ink-line bg-ink p-4 font-mono text-sm text-paper placeholder:text-paper-dim/50 focus:border-signal focus:outline-none resize-y"
          />
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 font-mono text-xs">
            <span className="text-signal">{manualTweets.length} tweets recognized</span>
            {manualLines.filter((l) => l.error && !l.tweet).length > 0 && (
              <span className="text-amber">
                {manualLines.filter((l) => l.error && !l.tweet).length} line
                {manualLines.filter((l) => l.error && !l.tweet).length === 1 ? '' : 's'} skipped (empty)
              </span>
            )}
            {manualLines.filter((l) => l.error && l.tweet).length > 0 && (
              <span className="text-amber">
                {manualLines.filter((l) => l.error && l.tweet).length} with unrecognized date
              </span>
            )}
          </div>
        </div>
      )}

      {/* Privacy note */}
      <div className="rounded-lg border border-ink-line p-4 flex items-start gap-3">
        <KeyRound size={18} className="text-signal mt-0.5 shrink-0" />
        <p className="text-sm text-paper-dim leading-relaxed">
          Parsing happens in your browser. Raw export files are never uploaded — only the
          snapshot you approve.
        </p>
      </div>
    </div>
  );
}

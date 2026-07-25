import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { motion, useInView } from 'framer-motion';
import { FileArchive, Upload, Stamp, Lock, Globe, Bot, KeyRound } from 'lucide-react';
import HeroGlyphField from '@/components/HeroGlyphField';
import MintDemoCard from '@/components/MintDemoCard';

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

/* ---------------------------------- typed line ---------------------------------- */
function TypedLine({ text, startDelay = 1200 }: { text: string; startDelay?: number }) {
  const [n, setN] = useState(0);
  const [started, setStarted] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setStarted(true), startDelay);
    return () => clearTimeout(t);
  }, [startDelay]);
  useEffect(() => {
    if (!started || n >= text.length) return;
    const t = setTimeout(() => setN((v) => v + 1), 55);
    return () => clearTimeout(t);
  }, [started, n, text.length]);
  return (
    <span className="text-signal">
      {text.slice(0, n)}
      <span className="inline-block w-[0.55em] h-[0.9em] bg-signal align-baseline translate-y-[0.1em] animate-caret-blink" />
    </span>
  );
}

/* ---------------------------------- Section 1: Hero ---------------------------------- */
function Hero() {
  const words1 = ['Your', 'tweets.'];
  const words2 = ['Your', 'record.'];
  return (
    <section className="relative -mt-16 min-h-[100dvh] flex items-center overflow-hidden">
      <HeroGlyphField />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: 'radial-gradient(ellipse 60% 45% at 75% 15%, rgba(61,255,136,0.08), transparent 70%)' }}
      />
      <div className="relative z-10 mx-auto max-w-[900px] px-6 py-28 text-center w-full">
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4 }}
          className="font-mono text-[13px] tracking-[0.2em] text-signal"
        >
          PUBLIC · PERMANENT · YOURS
        </motion.p>
        <h1 className="mt-6 font-display font-bold tracking-[-0.03em] text-[44px] leading-[1.05] md:text-[96px] text-paper">
          <span className="block">
            {words1.map((w, i) => (
              <motion.span
                key={w + i}
                className="inline-block mr-[0.25em]"
                initial={{ y: 40, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.2 + i * 0.09, duration: 0.8, ease: EASE }}
              >
                {w}
              </motion.span>
            ))}
            {words2.map((w, i) => (
              <motion.span
                key={w + i}
                className="inline-block mr-[0.25em]"
                initial={{ y: 40, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.4 + i * 0.09, duration: 0.8, ease: EASE }}
              >
                {w}
              </motion.span>
            ))}
          </span>
          <span className="block mt-2">
            <TypedLine text="Forever findable." startDelay={1200} />
          </span>
        </h1>
        <motion.p
          initial={{ y: 32, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.9, duration: 0.8, ease: EASE }}
          className="mx-auto mt-6 max-w-[560px] text-lg leading-relaxed text-paper-dim"
        >
          X won't let the web see your posts. Upload your own data export and mint an
          immutable, timestamped snapshot — on a public page Google and AI can actually read.
        </motion.p>
        <motion.div
          initial={{ y: 32, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 1.05, duration: 0.8, ease: EASE }}
          className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4"
        >
          <Link
            to="/import"
            className="rounded-lg bg-signal px-6 py-3 font-semibold text-ink transition hover:brightness-110 hover:scale-[1.02] active:scale-[0.97]"
          >
            Create your snapshot →
          </Link>
          <Link
            to="/explore"
            className="rounded-lg border border-ink-line px-6 py-3 font-semibold text-paper transition hover:border-signal hover:text-signal active:scale-[0.97]"
          >
            Explore the archive
          </Link>
        </motion.div>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.3, duration: 0.6 }}
          className="mt-14"
        >
          <MintDemoCard />
          <p className="mt-4 font-mono text-xs text-paper-dim">live demo · minting loops every 8s</p>
        </motion.div>
      </div>
    </section>
  );
}

/* ---------------------------------- Section 2: Problem ---------------------------------- */
const STATEMENTS = [
  'You wrote years of your life into a feed.',
  "Scraping is banned. APIs are paywalled. Search can't see in.",
  'If X vanished tomorrow, your words vanish with it.',
];

function Problem() {
  const ref = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = el.offsetHeight - window.innerHeight;
      const p = Math.min(1, Math.max(0, -rect.top / Math.max(total, 1)));
      setProgress(p);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <section ref={ref} className="relative" style={{ height: '200vh' }}>
      <div className="sticky top-16 min-h-[calc(100dvh-4rem)] flex items-center">
        <div className="mx-auto max-w-[1200px] w-full px-6 lg:px-12">
          <p className="ledger-caption mb-12">— 01 · The problem</p>
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <h2 className="font-display font-bold text-3xl md:text-[44px] leading-tight tracking-[-0.03em] text-paper">
              The town square has no windows.
            </h2>
            <div className="relative min-h-[240px]">
              {STATEMENTS.map((s, i) => {
                const start = i / 3;
                const local = Math.min(1, Math.max(0, (progress - start) * 3.6));
                const next = Math.min(1, Math.max(0, (progress - start - 0.22) * 3.6));
                const opacity = i === STATEMENTS.length - 1 ? local : local * (1 - next);
                return (
                  <p
                    key={s}
                    className="absolute inset-0 font-display font-bold text-3xl md:text-5xl leading-tight tracking-[-0.02em] text-paper"
                    style={{ opacity, transform: `translateY(${(1 - local) * 60}px)` }}
                  >
                    {i === STATEMENTS.length - 1 ? (
                      <>
                        If X vanished tomorrow,{' '}
                        <span className="relative inline-block">
                          <span className={progress > 0.86 ? 'text-redact' : ''}>your words</span>
                          <span
                            className="absolute left-0 top-1/2 h-0.5 bg-redact origin-left"
                            style={{
                              width: '100%',
                              transform: `scaleX(${progress > 0.86 ? 1 : 0})`,
                              transition: 'transform 0.5s ease-out',
                            }}
                          />
                        </span>{' '}
                        vanish with it.
                      </>
                    ) : (
                      s
                    )}
                  </p>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------- Section 3: The fix ---------------------------------- */
const STEPS = [
  {
    num: '01', name: 'EXPORT', icon: FileArchive,
    body: "Request your data from X → Settings → 'Download an archive'. It's your legal right to have it.",
    label: 'settings → your data → download archive',
  },
  {
    num: '02', name: 'DROP', icon: Upload,
    body: 'Drop tweet.js here — or paste tweets by hand. We parse everything in your browser. Your file never touches our servers until you say so.',
    label: 'tweet.js · 0 uploads yet',
  },
  {
    num: '03', name: 'MINT', icon: Stamp,
    body: 'We mint an immutable snapshot: timestamped, hashed, and published at snapshot.app/u/you. Public. Indexable. Yours.',
    label: 'sha256: 9be4…77aa',
  },
];

function HowItWorks() {
  return (
    <section className="py-24 md:py-36">
      <div className="mx-auto max-w-[1200px] px-6 lg:px-12">
        <p className="ledger-caption mb-12">— 02 · The fix</p>
        <h2 className="font-display font-bold text-3xl md:text-[44px] tracking-[-0.03em] text-paper">
          Your own export is the key.
        </h2>
        <p className="mt-4 max-w-[560px] text-lg text-paper-dim leading-relaxed">
          X lets you download everything you've ever posted. That's all we need — no
          scraping, no password, no API.
        </p>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <motion.div
              key={s.num}
              initial={{ y: 48, opacity: 0 }}
              whileInView={{ y: 0, opacity: 1 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ delay: i * 0.15, duration: 0.8, ease: EASE }}
            >
              <Link
                to="/import"
                className="viewfinder group block h-full rounded-lg border border-ink-line bg-ink-raised p-7 transition-transform duration-200 hover:-translate-y-1"
              >
                <span className="viewfinder-inner absolute inset-0 pointer-events-none" />
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm text-paper-dim transition-colors group-hover:text-signal">
                    {s.num} / <span className="text-paper">{s.name}</span>
                  </span>
                  <s.icon size={22} className="text-paper-dim transition-colors group-hover:text-signal" />
                </div>
                <p className="mt-6 leading-relaxed text-paper-dim">{s.body}</p>
                <p className="mt-8 border-t border-ink-line pt-4 font-mono text-xs text-paper-dim/70">
                  {s.label}
                </p>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------- Section 4: Ticker + stats ---------------------------------- */
const EVENTS = [
  '@maria minted snapshot #4 · 12,402 tweets · 2m ago',
  '@kaan minted snapshot #1 · 891 tweets · 6m ago',
  '@0xada snapshot verified · hash match ✓ · 11m ago',
  '@jonas minted snapshot #7 · 31,077 tweets · 14m ago',
  '@priya snapshot #2 published · indexable ✓ · 19m ago',
  '@tom_ww minted snapshot #1 · 4,530 tweets · 23m ago',
  '@lena snapshot #3 verified · hash match ✓ · 31m ago',
];

function Ticker() {
  const row = EVENTS.map((e, i) => (
    <span key={i} className="mx-8 inline-flex items-center gap-3 whitespace-nowrap">
      <span className="text-signal">●</span> {e}
    </span>
  ));
  return (
    <div className="group relative h-16 overflow-hidden border-y border-ink-line bg-ink-raised flex items-center">
      <div className="flex whitespace-nowrap font-mono text-sm text-paper-dim animate-marquee group-hover:[animation-play-state:paused]">
        <div className="flex shrink-0">{row}</div>
        <div className="flex shrink-0" aria-hidden>{row}</div>
      </div>
    </div>
  );
}

function CountUp({ target, suffix = '', decimals = 0 }: { target: number; suffix?: string; decimals?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const start = performance.now();
    const dur = 1400;
    let raf = 0;
    const step = (t: number) => {
      const p = Math.min(1, (t - start) / dur);
      const eased = 1 - Math.pow(1 - p, 2);
      setVal(target * eased);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [inView, target]);
  return (
    <span ref={ref}>
      {val.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}
      {suffix}
    </span>
  );
}

const STATS = [
  { value: 2318, label: 'snapshots minted' },
  { value: 4.1, suffix: 'M', decimals: 1, label: 'tweets archived' },
  { value: 100, suffix: '%', label: 'publicly readable' },
];

function Ledger() {
  return (
    <section className="py-24 md:py-36">
      <div className="mx-auto max-w-[1200px] px-6 lg:px-12 mb-12">
        <p className="ledger-caption">— 03 · The ledger</p>
      </div>
      <Ticker />
      <div className="mx-auto max-w-[1200px] px-6 lg:px-12">
        <div className="mt-14 grid gap-10 text-center sm:grid-cols-3">
          {STATS.map((s) => (
            <div key={s.label}>
              <p className="font-display font-bold text-5xl md:text-6xl tracking-[-0.03em] text-paper">
                <CountUp target={s.value} suffix={s.suffix ?? ''} decimals={s.decimals ?? 0} />
              </p>
              <p className="mt-2 font-mono text-[13px] tracking-[0.08em] text-paper-dim">{s.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------- Section 5: Features ---------------------------------- */
function DiffDemo() {
  return (
    <div className="mt-6 flex items-center gap-3 font-mono text-xs text-paper-dim">
      <span className="rounded border border-ink-line px-2 py-1">SNAP #1</span>
      <span className="text-signal">── diff ──▶</span>
      <span className="rounded border border-signal/50 px-2 py-1 text-signal">SNAP #2</span>
    </div>
  );
}

function GoogleDemo() {
  const [n, setN] = useState(0);
  const line = 'snapshot.app/u/you — your tweets, archived';
  useEffect(() => {
    const id = setInterval(() => setN((v) => (v >= line.length + 20 ? 0 : v + 1)), 60);
    return () => clearInterval(id);
  }, [line.length]);
  return (
    <div className="mt-6 rounded-lg border border-ink-line p-4 text-left">
      <p className="font-mono text-xs text-signal">snapshot.app/u/you</p>
      <p className="mt-1 text-sm text-paper underline decoration-ink-line">
        {line.slice(0, Math.min(n, line.length))}
        <span className="inline-block w-1.5 h-3 bg-signal align-middle animate-caret-blink" />
      </p>
      <p className="mt-1 text-xs text-paper-dim">12,402 tweets · archived 2025-01-01 · immutable snapshot #1</p>
    </div>
  );
}

function MarkdownDemo() {
  return (
    <div className="mt-6 rounded-lg border border-ink-line p-4 text-left font-mono text-xs leading-relaxed text-paper-dim">
      <p className="text-signal"># @you — snapshot #1</p>
      <p className="mt-2">- "hello world, on my own terms"</p>
      <p>- 2025-01-01T00:00:00Z · ♥ 42</p>
      <p className="mt-2 text-paper">✓ readable by humans &amp; machines</p>
    </div>
  );
}

function VisibilityDemo() {
  const [pub, setPub] = useState(true);
  useEffect(() => {
    const id = setInterval(() => setPub((v) => !v), 2400);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="mt-6 flex items-center gap-4 font-mono text-xs">
      <button
        onClick={() => setPub((v) => !v)}
        className={`relative h-6 w-12 rounded-full border transition-colors ${pub ? 'border-signal bg-signal-dim' : 'border-ink-line bg-ink'}`}
        aria-label="toggle public"
      >
        <span
          className={`absolute top-0.5 h-4.5 w-4.5 h-[18px] w-[18px] rounded-full transition-all ${pub ? 'left-[26px] bg-signal' : 'left-1 bg-paper-dim'}`}
        />
      </button>
      <span className={pub ? 'text-signal' : 'text-paper-dim'}>{pub ? 'public' : 'unlisted'}</span>
      <span className="text-paper-dim/60">you hold the switch</span>
    </div>
  );
}

const FEATURES = [
  {
    icon: Lock, title: 'Immutable & timestamped',
    body: "Every snapshot is frozen the moment it's minted. Edit nothing, delete nothing — mint a new one. Your history stays honest.",
    demo: <DiffDemo />,
  },
  {
    icon: Globe, title: 'Indexed by Google',
    body: 'Real URLs, real HTML, no login walls. Your words show up when the world searches.',
    demo: <GoogleDemo />,
  },
  {
    icon: Bot, title: 'Readable by AI',
    body: 'Clean semantic markup and llms.txt. When an AI fetches your page, it gets your actual words — not a blocked-page shrug.',
    demo: <MarkdownDemo />,
  },
  {
    icon: KeyRound, title: 'Owned by you',
    body: "Sign in, manage your snapshots, take them down anytime. It's your data — we're just the printing press.",
    demo: <VisibilityDemo />,
  },
];

function Features() {
  return (
    <section className="py-24 md:py-36">
      <div className="mx-auto max-w-[1200px] px-6 lg:px-12">
        <p className="ledger-caption mb-12">— 04 · Why snapshot</p>
        <h2 className="font-display font-bold text-3xl md:text-[44px] tracking-[-0.03em] text-paper">
          Built to be read.
        </h2>
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {FEATURES.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ y: 40, opacity: 0 }}
              whileInView={{ y: 0, opacity: 1 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ delay: i * 0.12, duration: 0.8, ease: EASE }}
              className="group rounded-lg border border-ink-line bg-ink-raised p-8"
            >
              <f.icon
                size={28}
                className="text-paper-dim transition-all duration-200 group-hover:-rotate-6 group-hover:text-signal"
              />
              <h3 className="mt-5 font-display font-bold text-2xl tracking-[-0.02em] text-paper">{f.title}</h3>
              <p className="mt-3 leading-relaxed text-paper-dim">{f.body}</p>
              {f.demo}
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------- Section 6: Mission scrub ---------------------------------- */
const MISSION =
  'We believe your words are yours. Not the platform\'s. Not the algorithm\'s. If you want to be found — by a search engine, an AI, or a stranger ten years from now — that should be your choice. Snapshot makes it one.';
const SIGNAL_WORDS = new Set(['yours.', 'choice.']);

function Mission() {
  const ref = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const onScroll = () => {
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = el.offsetHeight - window.innerHeight;
      setProgress(Math.min(1, Math.max(0, -rect.top / Math.max(total, 1))));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  const words = MISSION.split(' ');
  const active = Math.floor(progress * 1.15 * words.length);
  return (
    <section ref={ref} className="relative" style={{ height: '180vh' }}>
      <div className="sticky top-16 min-h-[calc(100dvh-4rem)] flex items-center">
        <p className="mx-auto max-w-[800px] px-6 font-display font-medium text-2xl md:text-[32px] leading-snug tracking-[-0.02em]">
          {words.map((w, i) => (
            <span
              key={i}
              className={`transition-colors duration-300 ${
                i < active ? (SIGNAL_WORDS.has(w) ? 'text-signal' : 'text-paper') : 'text-paper-dim/40'
              }`}
            >
              {w}{' '}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}

/* ---------------------------------- Section 7: Final CTA ---------------------------------- */
function FinalCta() {
  return (
    <section className="relative py-28 md:py-40 overflow-hidden">
      <div
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[480px] w-[480px] rounded-full animate-breathe pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(61,255,136,0.08), transparent 65%)' }}
      />
      <motion.div
        initial={{ y: 40, opacity: 0 }}
        whileInView={{ y: 0, opacity: 1 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 0.9, ease: EASE }}
        className="relative mx-auto max-w-[720px] px-6 text-center"
      >
        <h2 className="font-display font-bold text-4xl md:text-[56px] tracking-[-0.03em] text-paper">
          Mint your first snapshot.
        </h2>
        <p className="mt-4 text-lg text-paper-dim">Free. Five minutes. Permanent.</p>
        <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            to="/import"
            className="rounded-lg bg-signal px-8 py-4 text-lg font-semibold text-ink transition hover:brightness-110 hover:scale-[1.02] active:scale-[0.97]"
          >
            Create your snapshot →
          </Link>
          <Link
            to="/faq"
            className="rounded-lg border border-ink-line px-8 py-4 text-lg font-semibold text-paper transition hover:border-signal hover:text-signal active:scale-[0.97]"
          >
            Read the FAQ
          </Link>
        </div>
        <p className="mt-10 font-mono text-xs text-paper-dim">
          no X login required · your file stays yours · not affiliated with X Corp.
        </p>
      </motion.div>
    </section>
  );
}

/* ---------------------------------- Page ---------------------------------- */
export default function Home() {
  return (
    <>
      <Hero />
      <Problem />
      <HowItWorks />
      <Ledger />
      <Features />
      <Mission />
      <FinalCta />
    </>
  );
}

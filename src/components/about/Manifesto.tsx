import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(ScrollTrigger);

const LINES: { index: string; parts: { text: string; signal?: boolean }[] }[] = [
  { index: '01', parts: [{ text: 'You wrote it. Years of thought, jokes, grief, and work.' }] },
  { index: '02', parts: [{ text: 'The platform locks it in. No scraping. No export API. No Google.' }] },
  { index: '03', parts: [{ text: 'But they must give you your own data. One zip file. Everything.' }] },
  { index: '04', parts: [{ text: 'So we built a printing press for that zip file.' }] },
  {
    index: '05',
    parts: [
      { text: 'Your words, on the open web. Timestamped. Findable. ' },
      { text: 'Yours.', signal: true },
    ],
  },
];

/**
 * Pinned scroll manifesto — five lines swap with scroll over a 250vh range.
 * GSAP is isolated to this component (per library-isolation rule).
 */
export default function Manifesto() {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const lines = gsap.utils.toArray<HTMLElement>('.manifesto-line');
      gsap.set(lines, { yPercent: -50, autoAlpha: 0, y: 80 });
      gsap.set(lines[0], { autoAlpha: 1, y: 0 });

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: root.current,
          start: 'top top',
          end: '+=250%',
          pin: true,
          scrub: 0.5,
        },
      });

      lines.forEach((line, i) => {
        if (i === 0) return;
        tl.to(lines[i - 1], { autoAlpha: 0, y: -80, duration: 1, ease: 'power2.inOut' }, i * 2)
          .to(line, { autoAlpha: 1, y: 0, duration: 1, ease: 'power2.out' }, i * 2 + 0.6);
      });

      // Subtle signal-dim radial builds toward the final line
      tl.fromTo(
        '.manifesto-glow',
        { opacity: 0 },
        { opacity: 1, duration: 2, ease: 'power1.inOut' },
        (lines.length - 1) * 2,
      );
    },
    { scope: root },
  );

  return (
    <section ref={root} className="relative min-h-[100dvh] flex items-center justify-center overflow-hidden">
      <div
        className="manifesto-glow pointer-events-none absolute inset-0"
        style={{
          background: 'radial-gradient(ellipse 60% 50% at 50% 55%, rgba(26,58,40,0.5), transparent 70%)',
        }}
      />
      <div className="relative mx-auto max-w-[900px] px-6 lg:px-12 text-center">
        {LINES.map((line) => (
          <p
            key={line.index}
            className="manifesto-line absolute inset-x-6 lg:inset-x-12 top-1/2 font-display font-bold text-[26px] md:text-[40px] leading-[1.2] tracking-[-0.02em] text-paper"
          >
            <span className="block mb-6 font-mono text-[13px] tracking-[0.3em] text-paper-dim">
              {line.index} / 05
            </span>
            {line.parts.map((part, i) =>
              part.signal ? (
                <span
                  key={i}
                  className="text-signal text-[1.3em] inline-block"
                  style={{ textShadow: '0 0 32px rgba(61,255,136,0.45)' }}
                >
                  {part.text}
                </span>
              ) : (
                <span key={i}>{part.text}</span>
              ),
            )}
          </p>
        ))}
        {/* spacer keeps the pinned viewport height */}
        <p className="invisible font-display font-bold text-[26px] md:text-[40px] leading-[1.2]">
          <span className="block mb-6 font-mono text-[13px]">00 / 05</span>
          {LINES[1].parts[0].text}
        </p>
      </div>
    </section>
  );
}

import { memo, useEffect, useRef } from 'react';

const GLYPHS = [
  '@', '#', '0x', 'a3f9', '::', '12:04:55', '2025-01-01', 'c21e', '·', 'sha256',
  '09:41', 'T00:00:00Z', '01', '7f3e', '…', '23:59:59', 'b8d1', '0042', 'GMT',
];

interface Glyph {
  x: number; y: number; s: string; speed: number; alpha: number; dx: number; dy: number;
}

/** Canvas-2D particle field: tiny mono glyphs drifting upward, parting around cursor. */
function HeroGlyphField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = 0, h = 0, raf = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const mouse = { x: -9999, y: -9999 };
    let glyphs: Glyph[] = [];

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      w = rect.width; h = rect.height;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(120, Math.floor((w * h) / 9000));
      glyphs = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        s: GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
        speed: 0.2 + Math.random() * 0.3,
        alpha: 0.3 + Math.random() * 0.3,
        dx: 0, dy: 0,
      }));
    };

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
    };
    const onLeave = () => { mouse.x = -9999; mouse.y = -9999; };

    const tick = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.font = '12px "JetBrains Mono", monospace';
      for (const g of glyphs) {
        // cursor repel (radius 120px), displacement with lerp decay
        const rx = g.x - mouse.x, ry = g.y - mouse.y;
        const dist = Math.hypot(rx, ry);
        if (dist < 120 && dist > 0.01) {
          const f = (1 - dist / 120) * 1.4;
          g.dx += (rx / dist) * f;
          g.dy += (ry / dist) * f;
        }
        g.dx *= 0.95; g.dy *= 0.95;
        g.y -= g.speed;
        if (g.y < -20) { g.y = h + 20; g.x = Math.random() * w; }
        const px = g.x + g.dx, py = g.y + g.dy;
        ctx.fillStyle = `rgba(38,38,43,${g.alpha})`;
        ctx.fillText(g.s, px, py);
      }
      raf = requestAnimationFrame(tick);
    };

    resize();
    tick();
    window.addEventListener('resize', resize);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', zIndex: 1 }}
      aria-hidden
    />
  );
}

export default memo(HeroGlyphField);

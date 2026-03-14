import { useEffect, useRef } from 'react';

export default function Starfield() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    let raf;

    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    resize();
    window.addEventListener('resize', resize);

    const nebulae = Array.from({ length: 4 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      rx: 180 + Math.random() * 280,
      ry: 120 + Math.random() * 200,
      hue: Math.random() > 0.5 ? '139,124,248' : '93,173,226',
      alpha: 0.018 + Math.random() * 0.022,
    }));

    const layers = [
      { count: 220, speed: 0.006, size: [0.3, 0.7], alpha: [0.16, 0.40] },
      { count: 110, speed: 0.012, size: [0.5, 1.0], alpha: [0.28, 0.60] },
      { count:  45, speed: 0.022, size: [0.8, 1.6], alpha: [0.50, 0.85] },
    ];

    const stars = layers.flatMap(({ count, speed, size, alpha }) =>
      Array.from({ length: count }, () => {
        const angle = Math.random() * Math.PI * 2;
        return {
          x: Math.random() * 2000, y: Math.random() * 2000,
          vx: Math.cos(angle) * speed * (0.5 + Math.random() * 0.5),
          vy: Math.sin(angle) * speed * (0.5 + Math.random() * 0.5),
          r: size[0] + Math.random() * (size[1] - size[0]),
          baseAlpha: alpha[0] + Math.random() * (alpha[1] - alpha[0]),
          twinkleOffset: Math.random() * Math.PI * 2,
          twinkleSpeed: 0.004 + Math.random() * 0.008,
          glow: Math.random() > 0.82,
        };
      })
    );

    let t = 0;
    const draw = () => {
      const W = canvas.width, H = canvas.height;
      ctx.clearRect(0, 0, W, H);

      nebulae.forEach(n => {
        const r = Math.max(n.rx, n.ry);
        const grad = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, r);
        grad.addColorStop(0,   `rgba(${n.hue},${n.alpha})`);
        grad.addColorStop(0.5, `rgba(${n.hue},${n.alpha * 0.4})`);
        grad.addColorStop(1,   `rgba(${n.hue},0)`);
        ctx.save();
        ctx.scale(n.rx / r, n.ry / r);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(n.x * (r / n.rx), n.y * (r / n.ry), r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      stars.forEach(s => {
        s.x = (s.x + s.vx + canvas.width)  % canvas.width;
        s.y = (s.y + s.vy + canvas.height) % canvas.height;
        const twinkle = 0.7 + 0.3 * Math.sin(t * s.twinkleSpeed + s.twinkleOffset);
        const alpha = s.baseAlpha * twinkle;

        if (s.glow) {
          const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r * 5);
          g.addColorStop(0, `rgba(200,190,255,${alpha * 0.6})`);
          g.addColorStop(1, `rgba(200,190,255,0)`);
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 5, 0, Math.PI * 2); ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(210,205,255,${alpha})`;
        ctx.fill();
      });

      t++;
      raf = requestAnimationFrame(draw);
    };

    draw();
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
  }, []);

  return (
    <canvas ref={canvasRef}
      style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none', opacity: 1.0 }} />
  );
}

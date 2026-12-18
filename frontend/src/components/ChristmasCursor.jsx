import { useEffect, useRef } from 'react';

const LIGHT_PALETTE = [
  { fill: 'rgba(255, 255, 255, 0.96)', stroke: 'rgba(185, 28, 43, 0.42)' },
  { fill: 'rgba(214, 40, 57, 0.88)', stroke: 'rgba(255, 255, 255, 0.65)' },
  { fill: 'rgba(232, 108, 120, 0.86)', stroke: 'rgba(255, 255, 255, 0.55)' },
  { fill: 'rgba(212, 160, 65, 0.92)', stroke: 'rgba(255, 248, 226, 0.65)' },
];

const DARK_PALETTE = [
  { fill: 'rgba(255, 247, 220, 0.98)', stroke: 'rgba(255, 215, 130, 0.95)' },
  { fill: 'rgba(255, 198, 92, 0.95)', stroke: 'rgba(255, 244, 214, 0.8)' },
  { fill: 'rgba(255, 92, 112, 0.92)', stroke: 'rgba(255, 220, 225, 0.7)' },
  { fill: 'rgba(128, 236, 224, 0.9)', stroke: 'rgba(230, 255, 252, 0.7)' },
  { fill: 'rgba(255, 255, 255, 0.96)', stroke: 'rgba(255, 255, 255, 0.85)' },
];

function drawSnowflake(ctx, size) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    ctx.moveTo(0, 0);
    ctx.lineTo(cos * size, sin * size);
    const branchAt = size * 0.56;
    const branchLen = size * 0.34;
    const bx = cos * branchAt;
    const by = sin * branchAt;
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.cos(angle + 0.65) * branchLen, by + Math.sin(angle + 0.65) * branchLen);
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.cos(angle - 0.65) * branchLen, by + Math.sin(angle - 0.65) * branchLen);
  }
  ctx.stroke();
}

function drawSparkle(ctx, size) {
  const inner = size * 0.24;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? size : inner;
    const angle = (i * Math.PI) / 4;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

function drawBerryDot(ctx, size) {
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.55, 0, Math.PI * 2);
  ctx.fill();
}

export function ChristmasCursor({ theme = 'dark' }) {
  const canvasRef = useRef(null);
  const themeRef = useRef(theme);
  themeRef.current = theme;

  useEffect(() => {
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return undefined;

    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const particles = [];
    const trail = [];
    const MAX_PARTICLES = 135;
    const pointer = { x: -100, y: -100, lastSpawnX: -100, lastSpawnY: -100, active: false };
    let rafId = null;

    const spawnParticle = (x, y, burst = false) => {
      if (particles.length >= MAX_PARTICLES) {
        particles.shift();
      }
      const isDark = themeRef.current === 'dark';
      const palette = isDark ? DARK_PALETTE : LIGHT_PALETTE;
      const kindRoll = Math.random();
      const kind = kindRoll < 0.36 ? 'snowflake' : kindRoll < 0.78 ? 'sparkle' : 'dot';
      const color =
        kind === 'snowflake'
          ? {
              fill: 'rgba(255,255,255,0.96)',
              stroke: isDark
                ? Math.random() < 0.55
                  ? 'rgba(255,255,255,0.95)'
                  : 'rgba(180,245,240,0.88)'
                : Math.random() < 0.5
                  ? 'rgba(255,255,255,0.95)'
                  : 'rgba(185,28,43,0.48)',
            }
          : palette[Math.floor(Math.random() * palette.length)];

      const angle = burst ? Math.random() * Math.PI * 2 : (Math.random() - 0.5) * Math.PI;
      const speed = burst ? 1.2 + Math.random() * 2.8 : 0.28 + Math.random() * 0.85;

      particles.push({
        x: x + (Math.random() - 0.5) * (burst ? 6 : 14),
        y: y + (Math.random() - 0.5) * (burst ? 6 : 14),
        vx: Math.cos(angle) * speed * (burst ? 1 : 0.55),
        vy: burst ? Math.sin(angle) * speed - 0.55 : 0.42 + Math.random() * 0.92,
        size:
          kind === 'snowflake'
            ? 4.4 + Math.random() * 4.8
            : kind === 'sparkle'
              ? 3.8 + Math.random() * 4.8
              : 2.2 + Math.random() * 2.8,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.085,
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 0.035 + Math.random() * 0.04,
        life: 0,
        maxLife: burst ? 44 + Math.random() * 28 : 36 + Math.random() * 28,
        kind,
        color,
      });
    };

    const startLoop = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(tick);
    };

    const tick = () => {
      const isDark = themeRef.current === 'dark';
      ctx.clearRect(0, 0, width, height);

      if (trail.length > 1) {
        for (let i = trail.length - 1; i >= 0; i--) {
          trail[i].life += 1;
          if (trail[i].life >= trail[i].maxLife) {
            trail.splice(i, 1);
          }
        }

        if (trail.length > 1) {
          for (let i = 1; i < trail.length; i++) {
            const p0 = trail[i - 1];
            const p1 = trail[i];
            const alpha = (1 - p1.life / p1.maxLife) * (isDark ? 0.46 : 0.28);
            ctx.save();
            ctx.strokeStyle = isDark
              ? `rgba(255, 200, 102, ${alpha.toFixed(3)})`
              : `rgba(185, 28, 43, ${alpha.toFixed(3)})`;
            ctx.lineWidth = Math.max(0.8, (1 - p1.life / p1.maxLife) * (isDark ? 6.5 : 5.5));
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.stroke();

            ctx.strokeStyle = `rgba(255, 255, 255, ${(alpha * 1.4).toFixed(3)})`;
            ctx.lineWidth = Math.max(0.5, (1 - p1.life / p1.maxLife) * 2.4);
            ctx.stroke();
            ctx.restore();
          }
        }
      }

      if (pointer.active) {
        const grad = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 34);
        if (isDark) {
          grad.addColorStop(0, 'rgba(255, 210, 120, 0.22)');
          grad.addColorStop(0.5, 'rgba(255, 75, 98, 0.12)');
          grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        } else {
          grad.addColorStop(0, 'rgba(214, 40, 57, 0.16)');
          grad.addColorStop(0.55, 'rgba(255, 255, 255, 0.1)');
          grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 34, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += 1;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        p.swayPhase += p.swaySpeed;
        p.x += p.vx + Math.sin(p.swayPhase) * 0.42;
        p.y += p.vy;
        p.vy += 0.011;
        p.rotation += p.vRot;

        const progress = p.life / p.maxLife;
        const fadeIn = Math.min(1, progress * 5);
        const fadeOut = 1 - Math.pow(progress, 1.8);
        const alpha = fadeIn * fadeOut;
        const scale = 0.72 + fadeOut * 0.36;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.scale(scale, scale);
        ctx.globalAlpha = Math.max(0, alpha);

        if (p.kind === 'snowflake') {
          ctx.strokeStyle = p.color.stroke;
          ctx.lineWidth = 1.3;
          ctx.lineCap = 'round';
          if (isDark) {
            ctx.shadowColor = 'rgba(255, 255, 255, 0.55)';
            ctx.shadowBlur = 7;
          }
          drawSnowflake(ctx, p.size);
        } else if (p.kind === 'sparkle') {
          ctx.fillStyle = p.color.fill;
          ctx.shadowColor = isDark ? 'rgba(255, 200, 102, 0.75)' : 'rgba(214, 40, 57, 0.25)';
          ctx.shadowBlur = isDark ? 10 : 6;
          drawSparkle(ctx, p.size);
        } else {
          ctx.fillStyle = p.color.fill;
          if (isDark) {
            ctx.shadowColor = p.color.fill;
            ctx.shadowBlur = 8;
          }
          drawBerryDot(ctx, p.size);
        }

        ctx.restore();
      }

      if (particles.length > 0 || trail.length > 0 || pointer.active) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    };

    const onPointerMove = (e) => {
      if (e.pointerType === 'touch') return;
      const x = e.clientX;
      const y = e.clientY;
      pointer.x = x;
      pointer.y = y;
      pointer.active = true;

      trail.push({ x, y, life: 0, maxLife: 18 });
      if (trail.length > 18) trail.shift();

      const dx = x - pointer.lastSpawnX;
      const dy = y - pointer.lastSpawnY;
      const dist = Math.hypot(dx, dy);

      if (dist > 8) {
        pointer.lastSpawnX = x;
        pointer.lastSpawnY = y;
        const count = dist > 36 ? 2 : 1;
        for (let i = 0; i < count; i++) {
          spawnParticle(x, y, false);
        }
      }
      startLoop();
    };

    const onPointerDown = (e) => {
      if (e.pointerType === 'touch') return;
      for (let i = 0; i < 14; i++) {
        spawnParticle(e.clientX, e.clientY, true);
      }
      startLoop();
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    document.addEventListener('mouseleave', onPointerLeave, { passive: true });

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('mouseleave', onPointerLeave);
    };
  }, []);

  return <canvas ref={canvasRef} className="christmas-cursor-canvas" aria-hidden="true" />;
}

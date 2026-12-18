import { useMemo } from 'react';

export function Snowfall() {
  const flakes = useMemo(() => {
    const items = [];
    for (let i = 0; i < 24; i++) {
      const seed = (i * 9301 + 49297) % 233280;
      const r1 = seed / 233280;
      const r2 = ((i * 7621 + 12345) % 233280) / 233280;
      const r3 = ((i * 3571 + 9871) % 233280) / 233280;
      items.push({
        id: i,
        left: `${(r1 * 100).toFixed(2)}%`,
        size: `${(4 + r2 * 7).toFixed(1)}px`,
        opacity: (0.28 + r3 * 0.42).toFixed(2),
        duration: `${(11 + r2 * 14).toFixed(1)}s`,
        delay: `${(-r1 * 20).toFixed(1)}s`,
        drift: `${(-24 + r3 * 48).toFixed(0)}px`,
        isRed: i % 7 === 0,
      });
    }
    return items;
  }, []);

  return (
    <div className="ambient-snow" aria-hidden="true">
      {flakes.map((f) => (
        <span
          key={f.id}
          className={`ambient-flake ${f.isRed ? 'is-crimson' : ''}`}
          style={{
            left: f.left,
            width: f.size,
            height: f.size,
            opacity: f.opacity,
            animationDuration: f.duration,
            animationDelay: f.delay,
            '--drift': f.drift,
          }}
        />
      ))}
    </div>
  );
}

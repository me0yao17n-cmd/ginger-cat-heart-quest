import "./GreenhouseFinale.css";

const PARTICLES = Array.from({ length: 20 }, (_, i) => ({
  left: `${(i * 43 + 7) % 97}%`,
  top: `${(i * 29 + 11) % 78}%`,
  delay: `${-(i % 10) * 0.9}s`,
  duration: `${9 + (i % 5) * 1.7}s`,
  size: i % 5 === 0 ? 3 : 2,
}));

/** Ambient greenhouse finale overlay. It never alters the painted background. */
export function GreenhouseFinale({ motion }: { motion: boolean }) {
  return (
    <div aria-hidden="true" data-testid="greenhouse-finale" data-motion={motion} className="greenhouse-finale pointer-events-none absolute inset-0 overflow-hidden">
      <i className="greenhouse-window-light" />
      <i className="greenhouse-garland-light" />
      {PARTICLES.map((p, i) => (
        <i key={i} className="greenhouse-particle" style={{ left: p.left, top: p.top, width: p.size, height: p.size, animationDelay: p.delay, animationDuration: p.duration }} />
      ))}
      <i className="greenhouse-star greenhouse-star-a" />
      <i className="greenhouse-star greenhouse-star-b" />
      <i className="greenhouse-star greenhouse-star-c" />
    </div>
  );
}

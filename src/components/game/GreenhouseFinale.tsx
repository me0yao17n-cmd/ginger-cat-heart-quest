import "./GreenhouseFinale.css";

const DUST = Array.from({ length: 18 }, (_, index) => ({
  left: `${(index * 47 + 9) % 96}%`,
  top: `${(index * 31 + 12) % 72}%`,
  delay: `${-(index % 9) * 0.83}s`,
  duration: `${9 + (index % 5) * 2}s`,
  size: index % 4 === 0 ? 3 : 2,
}));

/** Subtle ambient animation for the existing greenhouse background; no painted pixels are replaced. */
export function GreenhouseFinale({ motion }: { motion: boolean }) {
  return (
    <div
      aria-hidden="true"
      data-testid="greenhouse-finale"
      data-motion={motion}
      className="greenhouse-finale pointer-events-none absolute inset-0 overflow-hidden"
    >
      <i className="greenhouse-window-glow" />
      <i className="greenhouse-lantern-glow" />
      {DUST.map((particle, index) => (
        <i
          key={index}
          className="greenhouse-dust"
          style={{
            left: particle.left,
            top: particle.top,
            width: particle.size,
            height: particle.size,
            animationDelay: particle.delay,
            animationDuration: particle.duration,
          }}
        />
      ))}
      <i className="greenhouse-glint greenhouse-glint-one" />
      <i className="greenhouse-glint greenhouse-glint-two" />
      <i className="greenhouse-glint greenhouse-glint-three" />
    </div>
  );
}

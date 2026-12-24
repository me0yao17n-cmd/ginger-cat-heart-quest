import "./GreenhouseCharacterRig.css";

const ROOT = "/assets/character-rig/";

function Layer({ file, className, alt = "" }: { file: string; className: string; alt?: string }) {
  return <img className={`gh-rig-layer ${className}`} src={`${ROOT}${file}`} alt={alt} draggable={false} />;
}

/** Separate upper-body layers for the quiet greenhouse ending. */
export function GreenhouseCharacterRig({ motion }: { motion: boolean }) {
  return (
    <div className="gh-character-rig" data-motion={motion} aria-label="Алина и Саша у окна">
      <div className="gh-person gh-alina" aria-label="Алина">
        <Layer file="alina-hair-back.png" className="alina-hair-back" />
        <Layer file="alina-torso.png" className="alina-torso" />
        <Layer file="alina-arm-left.png" className="alina-arm alina-arm-left" />
        <Layer file="alina-arm-right.png" className="alina-arm alina-arm-right" />
        <Layer file="alina-head.png" className="alina-head" />
        <Layer file="alina-eyes-open.png" className="alina-eyes" />
        <span className="alina-eyes-closed" aria-hidden="true" />
        <Layer file="alina-glasses.png" className="alina-glasses" />
        <Layer file="alina-hair-front.png" className="alina-hair-front" />
      </div>
      <div className="gh-person gh-sasha" aria-label="Саша">
        <Layer file="sasha-torso.png" className="sasha-torso" />
        <Layer file="sasha-arm-left.png" className="sasha-arm sasha-arm-left" />
        <Layer file="sasha-arm-right.png" className="sasha-arm sasha-arm-right" />
        <Layer file="sasha-head-stubble.png" className="sasha-head" />
      </div>
    </div>
  );
}

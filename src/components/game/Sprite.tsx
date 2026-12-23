import { useEffect, useRef, useState, type ReactNode } from "react";
import { BG_URLS, SPRITE_URLS, sceneUrl } from "@/game/assets";
import type { BgId, SceneId } from "@/game/story";
import { cn } from "@/lib/utils";

function useImageFailed(url: string | undefined) {
  const ref = useRef<HTMLImageElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    // Catches an image that already failed before the page became interactive.
    const img = ref.current;
    setFailed(Boolean(img && img.complete && img.naturalWidth === 0));
  }, [url]);
  return { ref, failed: failed || !url, onError: () => setFailed(true) };
}

/** A sprite from the sheet; draws the given pixel fallback if the image is missing or broken. */
export function Sprite({
  name,
  alt,
  fallback,
  className,
  eager,
}: {
  name: string;
  alt: string;
  fallback: ReactNode;
  className?: string;
  eager?: boolean;
}) {
  const url = SPRITE_URLS[name];
  const { ref, failed, onError } = useImageFailed(url);
  if (failed) return <>{fallback}</>;
  return (
    <img
      ref={ref}
      src={url}
      alt={alt}
      onError={onError}
      draggable={false}
      loading={eager ? "eager" : undefined}
      className={cn("pixelated block w-full select-none", className)}
    />
  );
}

const SCENE_CLASS: Record<BgId, string> = {
  title: "scene-title",
  parking: "scene-yard",
  living: "scene-flat",
  kitchen: "scene-flat",
  bedroom: "scene-flat",
  checkout: "scene-shop",
  home: "scene-flat",
  shop: "scene-shop",
  yard: "scene-yard",
  morning: "scene-flat",
  stairs: "scene-flat",
  attic: "scene-flat",
  greenhouse: "scene-flat",
};

/** A full-frame illustration above the painted room; tells the parent if it cannot be shown. */
function SceneLayer({ scene, priority, onFail }: { scene: SceneId; priority?: boolean; onFail?: () => void }) {
  const url = sceneUrl(scene);
  const { ref, failed, onError } = useImageFailed(url);
  useEffect(() => {
    if (failed) onFail?.();
  }, [failed, onFail]);
  if (failed) return null;
  return (
    <img
      ref={ref}
      src={url}
      alt=""
      width={384}
      height={256}
      onError={onError}
      draggable={false}
      data-scene={scene}
      fetchPriority={priority ? "high" : "auto"}
      className="scene-cg pixelated absolute inset-0 h-full w-full object-cover select-none"
    />
  );
}

/** Painted background over a CSS pixel scene, which stays visible if the image fails. */
export function Backdrop({
  id,
  priority,
  scene,
  onSceneFail,
}: {
  id: BgId;
  priority?: boolean;
  scene?: SceneId;
  onSceneFail?: () => void;
}) {
  const url = BG_URLS[id];
  const { ref, failed, onError } = useImageFailed(url);
  return (
    <div className={cn("absolute inset-0", SCENE_CLASS[id])} data-bg={id}>
      {failed ? null : (
        <img
          ref={ref}
          src={url}
          alt=""
          width={900}
          height={600}
          onError={onError}
          draggable={false}
          fetchPriority={priority && !scene ? "high" : "auto"}
          className="pixelated h-full w-full object-contain select-none"
        />
      )}
      {scene ? <SceneLayer key={scene} scene={scene} {...(priority ? { priority } : {})} {...(onSceneFail ? { onFail: onSceneFail } : {})} /> : null}
    </div>
  );
}

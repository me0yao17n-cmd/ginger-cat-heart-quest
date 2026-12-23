// CDN pointers for sprites and backgrounds, indexed by file name without extension
// ("alina-happy", "flat"). A missing entry makes the UI draw its pixel fallback.
interface AssetPointer {
  url: string;
}

const spriteFiles = import.meta.glob<AssetPointer>("../assets/cast/*.asset.json", {
  eager: true,
  import: "default",
});
const bgFiles = import.meta.glob<AssetPointer>("../assets/bg/*.asset.json", {
  eager: true,
  import: "default",
});
const renewedFiles = import.meta.glob<AssetPointer>("../assets/renewed/home-moment.webp.asset.json", {
  eager: true,
  import: "default",
});
const refinedFiles = import.meta.glob<AssetPointer>("../assets/final-cast/*.asset.json", {
  eager: true,
  import: "default",
});

const pixelFiles = import.meta.glob<AssetPointer>("../assets/pixel-v5/*.asset.json", { eager: true, import: "default" });

const sceneFiles = import.meta.glob<AssetPointer>("../assets/pixel-v6/*.asset.json", { eager: true, import: "default" });

const nightFiles = import.meta.glob<AssetPointer>("../assets/pixel-v7/*.asset.json", { eager: true, import: "default" });

const dayTwoFiles = import.meta.glob<AssetPointer>("../assets/pixel-v8/*.asset.json", { eager: true, import: "default" });

function indexByName(files: Record<string, AssetPointer>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [path, pointer] of Object.entries(files)) {
    const name = path.split("/").pop()?.split(".")[0];
    if (name) out[name] = pointer.url;
  }
  return out;
}

export const SPRITE_URLS = { ...indexByName(spriteFiles), ...indexByName(renewedFiles), ...indexByName(refinedFiles), ...indexByName(pixelFiles), ...indexByName(sceneFiles), ...indexByName(nightFiles), ...indexByName(dayTwoFiles) };
export const BG_URLS = { ...indexByName(bgFiles), ...indexByName(pixelFiles), ...indexByName(dayTwoFiles) };

// His grey hoodie on day two is the hoodie picture already drawn for the game.
for (const face of ["", "-happy", "-thinking"]) {
  const url = SPRITE_URLS[`sasha-day-hoodie${face}`];
  if (url) SPRITE_URLS[`sasha-day-grey${face}`] ??= url;
}

/** An outfit without its own picture yet is shown in the hoodie, so he never drops to the blocky fallback. */
export function withPicture(name: string): string {
  return SPRITE_URLS[name] ? name : name.replace(/^sasha-day-(zip|bomber)/, "sasha-day-hoodie");
}

/** Full-frame illustration for a story moment, or undefined when it has no picture. */
export function sceneUrl(scene: string): string | undefined {
  return SPRITE_URLS[`scene-${scene}`] ?? SPRITE_URLS[scene];
}

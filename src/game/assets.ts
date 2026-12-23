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

export const SPRITE_URLS = { ...indexByName(spriteFiles), ...indexByName(renewedFiles), ...indexByName(refinedFiles), ...indexByName(pixelFiles), ...indexByName(sceneFiles), ...indexByName(nightFiles), ...indexByName(dayTwoFiles), "sasha-day-zip": "/sasha-day-zip.svg", "sasha-day-white": "/sasha-day-white.svg" };
export const BG_URLS = { ...indexByName(bgFiles), ...indexByName(pixelFiles), ...indexByName(dayTwoFiles) };

/** Use a real available Sasha sprite for the chosen outfit; retain the hoodie only as a safety net. */
export function withPicture(name: string): string {
  if (SPRITE_URLS[name]) return name;\n  const custom = name.match(/^(sasha-day-(?:zip|white))(?:-(?:happy|thinking))?$/);\n  if (custom && SPRITE_URLS[custom[1]]) return custom[1];\n  return name.replace(/^sasha-day-(denim|flannel)/, "sasha-day-hoodie");
}

/** Full-frame illustration for a story moment, or undefined when it has no picture. */
export function sceneUrl(scene: string): string | undefined {
  return SPRITE_URLS[`scene-${scene}`] ?? SPRITE_URLS[scene];
}

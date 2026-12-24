// Drawing of the animated ending: a paper doll of each hero moving on a night roof.

export type Pictures = Record<string, HTMLImageElement | null>;

export interface EndingShot {
  /** Point of the 600×750 stage in the middle of the frame, and how close we are. */
  x: number;
  y: number;
  zoom: number;
  ms: number;
  text: string;
  /** How the heroes behave in this shot. */
  mood: "calm" | "alina" | "sasha" | "close";
  sound?: "spark" | "purr" | "win";
}

export const ENDING_SHOTS: readonly EndingShot[] = [
  { x: 300, y: 375, zoom: 1, ms: 4500, mood: "calm", text: "Ночная крыша. Тёплый ветер и гирлянда, которую больше никто не выключит." },
  { x: 196, y: 262, zoom: 2.3, ms: 4500, mood: "alina", text: "{A}: «Знаешь, а эхо в новой квартире всё-таки есть»." },
  { x: 400, y: 190, zoom: 2.3, ms: 4500, mood: "sasha", text: "{S}: «Есть. Смеётся твоим голосом»." },
  { x: 295, y: 310, zoom: 1.55, ms: 5000, mood: "close", text: "Она делает шаг ближе, а он наклоняет голову к ней.", sound: "spark" },
  { x: 300, y: 560, zoom: 1.6, ms: 4500, mood: "close", text: "{catName} приходит и садится между ними. Конечно.", sound: "purr" },
  { x: 300, y: 375, zoom: 1, ms: 6000, mood: "close", text: "Конец", sound: "win" },
];

export interface Moment {
  /** Seconds since the start of the film, and since the start of the shot. */
  time: number;
  since: number;
  camera: { x: number; y: number; zoom: number };
  shot: EndingShot;
}

type Ctx = CanvasRenderingContext2D;

/** A pseudo-random number that stays the same from frame to frame. */
const rnd = (n: number) => {
  const v = Math.sin(n * 127.1) * 43758.5453;
  return v - Math.floor(v);
};

function sky(ctx: Ctx, time: number) {
  const gradient = ctx.createLinearGradient(0, 0, 0, 750);
  gradient.addColorStop(0, "#120a2a");
  gradient.addColorStop(0.55, "#3a1d55");
  gradient.addColorStop(1, "#7a3a6e");
  ctx.fillStyle = gradient;
  ctx.fillRect(-100, -100, 800, 950);
  for (let i = 0; i < 90; i++) {
    ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(time * (0.5 + rnd(i)) + i));
    ctx.fillStyle = "#ffe9f7";
    const size = rnd(i + 9) > 0.9 ? 4 : 2;
    ctx.fillRect(rnd(i) * 600, rnd(i + 40) * 430, size, size);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#ffe4c9";
  ctx.shadowColor = "#ffd6b0";
  ctx.shadowBlur = 30;
  ctx.beginPath();
  ctx.arc(505, 105, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  // City
  for (let i = 0; i < 16; i++) {
    const x = i * 40 - 10;
    const h = 90 + rnd(i + 3) * 150;
    ctx.fillStyle = i % 2 ? "#1d1035" : "#251343";
    ctx.fillRect(x, 560 - h, 40, h);
    for (let w = 0; w < 24; w++) {
      if (rnd(i * 31 + w) < 0.62) continue;
      const on = Math.sin(time * 0.3 + i * 7 + w * 3) > -0.8;
      ctx.fillStyle = on ? "#ffc58f" : "#4a2f66";
      const wy = 575 - h + Math.floor(w / 3) * 18;
      if (wy < 540) ctx.fillRect(x + 7 + (w % 3) * 11, wy, 5, 8);
    }
  }
  // Roof
  ctx.fillStyle = "#2a1733";
  ctx.fillRect(-100, 560, 800, 300);
  ctx.fillStyle = "#432548";
  ctx.fillRect(-100, 560, 800, 12);
  ctx.fillStyle = "#371e40";
  for (let y = 600; y < 760; y += 32) ctx.fillRect(-100, y, 800, 3);
}

function garland(ctx: Ctx, time: number) {
  const point = (i: number) => {
    const t = i / 14;
    return { x: -20 + t * 640, y: 26 + Math.sin(t * Math.PI) * 46 + Math.sin(time * 1.6 + i * 0.7) * 3 };
  };
  ctx.strokeStyle = "#160c26";
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i <= 14; i++) {
    const p = point(i);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
  for (let i = 1; i < 14; i++) {
    const p = point(i);
    ctx.shadowColor = "#ff8fd0";
    ctx.shadowBlur = 12 + 8 * Math.sin(time * 2.4 + i * 1.7);
    ctx.fillStyle = i % 2 ? "#ffc4ea" : "#ffe2a8";
    ctx.fillRect(p.x - 5, p.y + 3, 10, 12);
  }
  ctx.shadowBlur = 0;
}

interface Part { dx: number; y: number; scale?: number; mirror?: boolean; angle?: number; pivot?: number }

/** Draws a part centred at `dx`, with its top at `y`; `angle` turns it around a point near its top. */
function part(ctx: Ctx, image: HTMLImageElement | null | undefined, { dx, y, scale = 1, mirror = false, angle = 0, pivot = 0 }: Part) {
  if (!image) return;
  const w = image.width * scale;
  const h = image.height * scale;
  ctx.save();
  ctx.translate(dx, y + pivot);
  if (angle) ctx.rotate(angle);
  if (mirror) ctx.scale(-1, 1);
  ctx.drawImage(image, -w / 2, -pivot, w, h);
  ctx.restore();
}

/** Like `part`, but the lower strands drift in the wind: the picture is drawn in thin rows. */
function flowing(ctx: Ctx, image: HTMLImageElement | null | undefined, at: Part, time: number, amount: number, fixed: number) {
  if (!image) return;
  const scale = at.scale ?? 1;
  const w = image.width * scale;
  const gust = 0.75 + 0.45 * Math.sin(time * 0.8) * Math.sin(time * 0.37 + 1);
  const row = 3;
  for (let top = 0; top < image.height; top += row) {
    const t = Math.max(0, (top / image.height - fixed) / (1 - fixed));
    const wave = Math.sin(time * 2.6 - t * 3.4) + 0.35 * Math.sin(time * 4.7 - t * 7);
    const shift = time ? t * t * amount * gust * (wave + 0.8) : 0;
    const height = Math.min(row, image.height - top);
    ctx.drawImage(image, 0, top, image.width, height, at.dx - w / 2 + shift, at.y + top * scale, w, height * scale + 0.6);
  }
}

/** True for a short moment every few seconds. */
const blink = (time: number, every: number, offset: number) => time > 0 && (time + offset) % every < 0.16;

function alina(ctx: Ctx, p: Pictures, m: Moment, near: number) {
  const { time, shot } = m;
  const breath = Math.sin(time * 1.9) * 2;
  const talking = shot.mood === "alina" && m.since > 0.6 && m.since < 2.8 && Math.sin(time * 14) > 0;
  const happy = shot.mood === "close" || (shot.mood === "alina" && m.since >= 2.8) || (shot.mood === "sasha" && m.since > 1.8);
  const eyesShut = blink(time, 3.4, 0.4) || (shot.mood === "close" && m.since > 1.4);
  const tilt = near * 0.09 + Math.sin(time * 0.9) * 0.012;

  // Legs stay put; everything above the skirt breathes.
  part(ctx, p["a-leg"], { dx: -27, y: 455, scale: 0.88 });
  part(ctx, p["a-leg"], { dx: 27, y: 455, scale: 0.88, mirror: true });
  part(ctx, p["a-shoeL"], { dx: -39, y: 668 });
  part(ctx, p["a-shoeR"], { dx: 39, y: 668 });

  const head = (draw: () => void) => {
    ctx.save();
    ctx.translate(0, 200 + breath);
    ctx.rotate(tilt);
    ctx.translate(0, -200);
    draw();
    ctx.restore();
  };
  head(() => flowing(ctx, p["a-back"], { dx: 0, y: 4 }, time, 17, 0.28));
  const swing = Math.sin(time * 1.9) * 0.02;
  part(ctx, p["a-handL"], { dx: -101, y: 400 + breath, scale: 0.62, angle: swing });
  part(ctx, p["a-handR"], { dx: 101 + near * 12, y: 400 + breath, scale: 0.62, angle: -swing - near * 0.25 });
  if (p["a-skirt"]) flowing(ctx, p["a-skirt"], { dx: 0, y: 366, scale: 0.92 }, time, 4, 0.35);
  part(ctx, p["a-torso"], { dx: 0, y: 196 + breath, scale: 0.9 });
  head(() => {
    part(ctx, p["a-head"], { dx: 0, y: 44 });
    part(ctx, p[talking ? "a-talk" : happy ? "a-smile" : "a-mouth"], { dx: 0, y: 156, scale: 0.6 });
    const eye = eyesShut ? "shut" : "eye";
    part(ctx, p[`a-${eye}L`], { dx: -27, y: eyesShut ? 118 : 112, scale: 0.78 });
    part(ctx, p[`a-${eye}R`], { dx: 27, y: eyesShut ? 118 : 112, scale: 0.78 });
    part(ctx, p["a-browL"], { dx: -28, y: happy ? 96 : 99, scale: 0.8 });
    part(ctx, p["a-browR"], { dx: 28, y: happy ? 96 : 99, scale: 0.8 });
    part(ctx, p["a-glasses"], { dx: 0, y: 104, scale: 0.9 });
    flowing(ctx, p["a-bangs"], { dx: 0, y: 16, scale: 0.98 }, time, 9, 0.45);
  });
}

function sasha(ctx: Ctx, p: Pictures, m: Moment, near: number) {
  const { time, shot } = m;
  const breath = Math.sin(time * 1.6 + 1.4) * 2.4;
  const talking = shot.mood === "sasha" && m.since > 0.6 && m.since < 2.8 && Math.sin(time * 13) > 0;
  const happy = shot.mood === "close" || (shot.mood === "sasha" && m.since >= 2.8) || (shot.mood === "alina" && m.since > 3);
  const eyesShut = blink(time, 4.1, 2.2) || (shot.mood === "close" && m.since > 2);
  const tilt = -near * 0.13 + Math.sin(time * 0.7 + 2) * 0.01;

  for (const side of [-1, 1]) {
    const s = side < 0 ? "L" : "R";
    part(ctx, p[`s-shoe${s}`], { dx: side * 58, y: 736 });
    part(ctx, p[`s-ankle${s}`], { dx: side * 48, y: 640 });
    part(ctx, p[`s-leg${s}`], { dx: side * 44, y: 500 });
  }
  part(ctx, p["s-shorts"], { dx: 0, y: 424 });
  const swing = Math.sin(time * 1.6) * 0.018;
  // His arm on her side reaches behind her shoulders.
  part(ctx, p["s-armL"], { dx: -112, y: 262 + breath, angle: swing + near * 0.3, pivot: 20 });
  part(ctx, p["s-armR"], { dx: 112, y: 262 + breath, angle: -swing, pivot: 20 });
  part(ctx, p["s-shirt"], { dx: 0, y: 192 + breath });

  ctx.save();
  ctx.translate(0, 230 + breath);
  ctx.rotate(tilt);
  ctx.translate(0, -230);
  part(ctx, p["s-head"], { dx: 0, y: 20 });
  part(ctx, p[talking ? "s-talk" : happy ? "s-smile" : "s-mouth"], { dx: 0, y: 143, scale: 0.75 });
  if (eyesShut) {
    part(ctx, p["s-shutL"], { dx: -22, y: 108, scale: 0.9 });
    part(ctx, p["s-shutR"], { dx: 22, y: 108, scale: 0.9 });
  } else {
    part(ctx, p["s-eyeL"], { dx: -22, y: 92, scale: 0.9 });
    part(ctx, p["s-eyeR"], { dx: 22, y: 92, scale: 0.9 });
  }
  part(ctx, p["s-hair"], { dx: 0, y: 6, scale: 1.07 });
  ctx.restore();
  part(ctx, p["s-chain"], { dx: Math.sin(time * 2.2) * 1.5, y: 214 + breath, scale: 0.9, angle: Math.sin(time * 2.2) * 0.02 });
}

function cat(ctx: Ctx, p: Pictures, time: number, arrived: number) {
  if (arrived <= 0) return;
  const x = -70 + 370 * Math.min(1, arrived);
  const hop = arrived < 1 ? Math.abs(Math.sin(time * 9)) * 10 : Math.sin(time * 3) * 1.5;
  const image = p["cat"];
  if (image) {
    const h = 130;
    const w = (image.width / image.height) * h;
    ctx.drawImage(image, x - w / 2, 690 - h - hop, w, h);
    return;
  }
  // Pixel cat in case the drawing cannot load.
  const block = (bx: number, by: number, w: number, h: number, colour: string) => {
    ctx.fillStyle = colour;
    ctx.fillRect(x + bx, 690 - hop + by, w, h);
  };
  block(-26, -52, 52, 52, "#e8873c");
  block(-32, -96, 64, 48, "#f29a4a");
  block(-32, -112, 16, 18, "#f29a4a");
  block(16, -112, 16, 18, "#f29a4a");
  block(-18, -76, 8, 6, "#2a1733");
  block(10, -76, 8, 6, "#2a1733");
  block(-5, -64, 10, 6, "#ff9fc8");
  block(24, -20 + Math.round(Math.sin(time * 4) * 6), 34, 12, "#e8873c");
}

export function drawEnding(ctx: Ctx, p: Pictures, m: Moment) {
  const { camera, time, shot } = m;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  // Keep the frame inside the stage.
  const halfW = 300 / camera.zoom;
  const halfH = 375 / camera.zoom;
  const cx = Math.max(halfW, Math.min(600 - halfW, camera.x));
  const cy = Math.max(halfH, Math.min(750 - halfH, camera.y));
  ctx.setTransform(camera.zoom, 0, 0, camera.zoom, 300 - cx * camera.zoom, 375 - cy * camera.zoom);

  sky(ctx, time);
  garland(ctx, time);

  // 0 — apart, 1 — close together.
  const index = ENDING_SHOTS.indexOf(shot);
  const near = shot.mood !== "close" ? 0 : index === 3 ? Math.min(1, m.since / 1.6) : 1;
  const size = 0.76;
  const stand = (x: number, draw: () => void) => {
    ctx.fillStyle = "rgba(10,4,20,0.4)";
    ctx.beginPath();
    ctx.ellipse(x, 690, 80, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(x, 690 - 815 * size);
    ctx.scale(size, size);
    draw();
    ctx.restore();
  };
  // His shoes end lower than hers in the drawing; both stand on the same line.
  stand(400 - near * 52, () => sasha(ctx, p, m, near));
  stand(196 + near * 52, () => {
    ctx.translate(0, 90);
    alina(ctx, p, m, near);
  });
  cat(ctx, p, time, index < 4 ? 0 : index === 4 ? (m.since / 1.8) || 0.001 : 1);

  // Petals carried by the wind.
  for (let i = 0; i < 26; i++) {
    const speed = 30 + rnd(i) * 60;
    const x = ((rnd(i + 5) * 700 + time * speed) % 700) - 50;
    const y = ((rnd(i + 11) * 750 + time * 14 + Math.sin(time * 2 + i) * 18) % 750);
    ctx.fillStyle = i % 3 ? "#ffb3dd" : "#ffe2a8";
    ctx.globalAlpha = 0.75;
    ctx.fillRect(x, y, 5, Math.sin(time * 5 + i) > 0 ? 5 : 2);
  }
  // Little hearts once they are together.
  if (near > 0.9) {
    ctx.font = "26px sans-serif";
    for (let i = 0; i < 5; i++) {
      const t = (time * 0.35 + i / 5) % 1;
      ctx.globalAlpha = 1 - t;
      ctx.fillStyle = "#ff8fc8";
      ctx.fillText("♥", 285 + Math.sin(t * 7 + i) * 34, 215 - t * 130);
    }
  }
  ctx.globalAlpha = 1;
}

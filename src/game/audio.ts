// Built-in 8-bit soundtrack and effects, synthesised with the Web Audio API.
// Browsers only allow sound after a tap, so the UI calls unlockAudio() on input.

const NOTE_INDEX: Record<string, number> = {
  C: 0,
  "C#": 1,
  D: 2,
  "D#": 3,
  E: 4,
  F: 5,
  "F#": 6,
  G: 7,
  "G#": 8,
  A: 9,
  "A#": 10,
  B: 11,
};

function freq(note: string): number {
  const match = /^([A-G]#?)(\d)$/.exec(note);
  if (!match) return 440;
  const index = NOTE_INDEX[match[1] ?? "A"] ?? 9;
  const octave = Number(match[2] ?? "4");
  return 440 * 2 ** ((index - 9) / 12 + (octave - 4));
}

// Am – F – C – G, eighth notes; "-" is a rest.
const LEAD = (
  "A4 C5 E5 C5 A4 C5 E5 G5 F4 A4 C5 A4 F4 A4 C5 E5 " +
  "E5 D5 C5 G4 E4 G4 C5 D5 D5 B4 G4 B4 D5 E5 D5 B4 " +
  "A4 - E5 - C5 E5 A5 G5 F5 - C5 - A4 C5 F5 E5 " +
  "E5 - G5 - C5 E5 G5 E5 D5 - B4 - G4 B4 D5 -"
).split(" ");
// One bass note per quarter.
const BASS = "A2 A2 E3 A2 F2 F2 C3 F2 C3 C3 G2 C3 G2 G2 D3 G2".split(" ");

const TEMPO = 108;
const EIGHTH = 60 / TEMPO / 2;
const MUSIC_VOLUME = 0.5;

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let musicBus: GainNode | null = null;
let timer: number | null = null;
let nextTime = 0;
let step = 0;
let enabled = true;
let effectsEnabled = true;
let voicesEnabled = true;

function tone(
  bus: AudioNode,
  type: OscillatorType,
  frequency: number,
  at: number,
  duration: number,
  volume: number,
): void {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, at);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.linearRampToValueAtTime(volume, at + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  osc.connect(gain);
  gain.connect(bus);
  osc.start(at);
  osc.stop(at + duration + 0.03);
}

// ── Mood: each place and time of day sounds a little different ──
export type Mood = "day" | "outside" | "night" | "magic";

/** Which mood a scene has. Pure, so it can be tested. */
export function moodFor(bg: string, light?: string): Mood {
  if (light === "pop" || light === "dark" || light === "phone" || light === "garland") return "night";
  if (bg === "parking" || bg === "yard") return "outside";
  if (bg === "greenhouse" || bg === "attic" || bg === "stairs") return "magic";
  return "day";
}

let mood: Mood = "day";
let wind: GainNode | null = null;

/** Soft looping winter wind: filtered noise with a slow swell. */
function makeWind(): void {
  if (!ctx || !musicBus || wind) return;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  noise.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 420;
  filter.Q.value = 0.8;
  const swell = ctx.createOscillator();
  const depth = ctx.createGain();
  swell.frequency.value = 0.13;
  depth.gain.value = 180;
  swell.connect(depth);
  depth.connect(filter.frequency);
  wind = ctx.createGain();
  wind.gain.value = 0;
  noise.connect(filter);
  filter.connect(wind);
  wind.connect(musicBus);
  noise.start();
  swell.start();
}

export function setMood(next: Mood): void {
  mood = next;
  if (ctx && wind) wind.gain.setTargetAtTime(mood === "outside" ? 0.22 : mood === "night" ? 0.07 : 0, ctx.currentTime, 0.6);
}

function schedule(): void {
  if (!ctx || !musicBus) return;
  while (nextTime < ctx.currentTime + 0.25) {
    const lead = LEAD[step % LEAD.length];
    if (lead && lead !== "-") {
      // Night is a slow lullaby an octave down; magic places add little bells.
      if (mood === "night") { if (step % 2 === 0) tone(musicBus, "sine", freq(lead) / 2, nextTime, EIGHTH * 2.6, 0.12); }
      else tone(musicBus, "square", freq(lead), nextTime, EIGHTH * 0.92, mood === "outside" ? 0.07 : 0.1);
      if (mood === "magic" && step % 8 === 4) tone(musicBus, "sine", freq(lead) * 4, nextTime, EIGHTH * 3, 0.05);
    }
    if (step % 2 === 0) {
      const bass = BASS[(step / 2) % BASS.length];
      if (bass) tone(musicBus, "triangle", freq(bass), nextTime, EIGHTH * 1.8, 0.22);
    }
    nextTime += EIGHTH;
    step = (step + 1) % LEAD.length;
  }
}

function startMusic(): void {
  if (!ctx || timer !== null) return;
  nextTime = ctx.currentTime + 0.08;
  timer = window.setInterval(schedule, 60);
  schedule();
}

function stopMusic(): void {
  if (timer !== null) {
    window.clearInterval(timer);
    timer = null;
  }
}

function sync(): void {
  if (!ctx || !master) return;
  const audible = (enabled || effectsEnabled || voicesEnabled) && !document.hidden;
  musicBus?.gain.setTargetAtTime(enabled ? MUSIC_VOLUME : 0, ctx.currentTime, 0.03);
  master.gain.setTargetAtTime(audible ? 0.35 : 0, ctx.currentTime, 0.03);
  if (audible) {
    void ctx.resume();
    startMusic();
  } else {
    stopMusic();
  }
}

/** Call from a tap or key press: creates the audio context and starts the melody if sound is on. */
export function unlockAudio(): void {
  if (typeof window === "undefined") return;
  if (!ctx) {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    musicBus = ctx.createGain();
    musicBus.gain.value = MUSIC_VOLUME;
    musicBus.connect(master);
    makeWind();
    setMood(mood);
    document.addEventListener("visibilitychange", sync);
  }
  sync();
}

export function setSoundEnabled(on: boolean): void {
  enabled = on;
  sync();
}

export function setEffectsEnabled(on: boolean): void { effectsEnabled = on; sync(); }

export function setVoicesEnabled(on: boolean): void { voicesEnabled = on; sync(); }

/** A tone that slides from one pitch to another: meows, purrs and little jingles. */
function glide(
  type: OscillatorType,
  from: number,
  to: number,
  at: number,
  duration: number,
  volume: number,
): void {
  if (!ctx || !master) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, at);
  osc.frequency.exponentialRampToValueAtTime(to, at + duration);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.linearRampToValueAtTime(volume, at + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  osc.connect(gain);
  gain.connect(master);
  osc.start(at);
  osc.stop(at + duration + 0.03);
}

export type Sfx = "blip" | "pick" | "spark" | "type" | "purr" | "meow" | "miss" | "win" | "lose" | "page" | "menu" | "choice" | "advance" | "start" | "door" | "footstep" | "error" | "reward" | "heartbeat";

const SFX_NOTES: Partial<Record<Sfx, string[]>> = {
  type: ["D5"],
  blip: ["E5"],
  pick: ["C6", "G6"],
  spark: ["C6", "E6", "G6", "C7"],
  win: ["C5", "E5", "G5", "C6", "E6", "G6"],
  lose: ["E4", "C4", "A3"],
  page: ["A4", "E5"],
  menu: ["G5"],
  choice: ["E5", "A5"],
  advance: ["A4", "C5", "E5"],
  start: ["C5", "E5", "G5", "C6"],
  reward: ["G5", "B5", "D6", "G6"],
};

export function sfx(kind: Sfx): void {
  if (!ctx || !master || !effectsEnabled || document.hidden) return;
  const start = ctx.currentTime + 0.01;
  if (kind === "meow") {
    glide("square", 520, 880, start, 0.09, 0.1);
    glide("square", 880, 440, start + 0.09, 0.22, 0.1);
    return;
  }
  if (kind === "purr") {
    for (let i = 0; i < 7; i++) glide("sawtooth", 62, 48, start + i * 0.07, 0.06, 0.2);
    return;
  }
  if (kind === "miss" || kind === "error") {
    glide("square", kind === "error" ? 260 : 220, 110, start, 0.16, 0.12);
    return;
  }
  if (kind === "door") {
    glide("triangle", 150, 72, start, 0.18, 0.16);
    tone(master, "square", 95, start + 0.12, 0.045, 0.07);
    return;
  }
  if (kind === "footstep") {
    tone(master, "triangle", 105 + (step % 2) * 18, start, 0.045, 0.055);
    return;
  }
  if (kind === "heartbeat") {
    glide("sine", 78, 52, start, 0.12, 0.12);
    glide("sine", 72, 48, start + 0.17, 0.13, 0.1);
    return;
  }
  (SFX_NOTES[kind] ?? []).forEach((note, i) => {
    const duration = kind === "type" ? 0.025 : kind === "menu" ? 0.045 : 0.09;
    const volume = kind === "type" ? 0.025 : kind === "menu" ? 0.07 : kind === "advance" ? 0.1 : 0.16;
    if (master) tone(master, kind === "spark" || kind === "win" || kind === "start" || kind === "reward" || kind === "advance" ? "triangle" : "square", freq(note), start + i * (kind === "start" || kind === "reward" ? 0.085 : 0.06), duration, volume);
  });
}

// ── Retro "voices": every character speaks in short beeps of their own pitch and timbre ──
export type Voice = "alina" | "sasha" | "cat" | "narrator";

const VOICES: Record<Voice, { type: OscillatorType; base: number; length: number; volume: number }> = {
  alina: { type: "square", base: 587, length: 0.05, volume: 0.085 },
  sasha: { type: "triangle", base: 196, length: 0.065, volume: 0.24 },
  cat: { type: "sine", base: 880, length: 0.08, volume: 0.14 },
  narrator: { type: "sine", base: 740, length: 0.02, volume: 0.035 },
};

// Vowels sing a little higher, so a line gets its own melody instead of one repeated beep.
const VOWEL_STEP: Record<string, number> = { а: 0, о: -2, у: -4, ы: -1, э: 2, и: 5, е: 3, ё: 1, ю: 4, я: 7 };

/** Semitone offset for a letter; consonants stay near the base pitch. Pure, so it can be tested. */
export function voicePitchStep(char: string): number {
  const letter = char.toLowerCase();
  const vowel = VOWEL_STEP[letter];
  if (vowel !== undefined) return vowel;
  return ((letter.codePointAt(0) ?? 0) % 3) - 1;
}

/** One beep of a character's voice for the letter being typed. */
export function voiceBlip(who: Voice, char: string): void {
  if (!ctx || !master || !voicesEnabled || document.hidden) return;
  const voice = VOICES[who];
  const pitch = voice.base * 2 ** (voicePitchStep(char) / 12);
  const at = ctx.currentTime + 0.005;
  if (who === "cat") glide("sine", pitch, pitch * 0.7, at, voice.length, voice.volume);
  else tone(master, voice.type, pitch, at, voice.length, voice.volume);
}

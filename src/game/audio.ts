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
let apartmentAmbience: { source: AudioBufferSourceNode; oscillator: OscillatorNode; bus: GainNode } | null = null;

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

function schedule(): void {
  if (!ctx || !musicBus) return;
  while (nextTime < ctx.currentTime + 0.25) {
    const lead = LEAD[step % LEAD.length];
    if (lead && lead !== "-") tone(musicBus, "square", freq(lead), nextTime, EIGHTH * 0.92, 0.1);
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
  apartmentAmbience?.bus.gain.setTargetAtTime(effectsEnabled ? 1 : 0, ctx.currentTime, 0.08);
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

/** Adds a very quiet, seamless nighttime room tone while the apartment is being explored. */
export function setApartmentAmbience(on: boolean): void {
  if (!ctx || !master) return;
  if (!on) {
    if (apartmentAmbience) {
      try { apartmentAmbience.source.stop(); } catch { /* Already stopped. */ }
      try { apartmentAmbience.oscillator.stop(); } catch { /* Already stopped. */ }
      apartmentAmbience.bus.disconnect();
      apartmentAmbience = null;
    }
    return;
  }
  if (apartmentAmbience) return;
  const bus = ctx.createGain();
  bus.gain.value = effectsEnabled ? 1 : 0;
  bus.connect(master);
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const channel = buffer.getChannelData(0);
  for (let i = 0; i < channel.length; i++) channel[i] = (Math.random() * 2 - 1) * 0.12;
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const noiseGain = ctx.createGain();
  source.buffer = buffer;
  source.loop = true;
  filter.type = "lowpass";
  filter.frequency.value = 420;
  noiseGain.gain.value = 0.12;
  source.connect(filter);
  filter.connect(noiseGain);
  noiseGain.connect(bus);
  const oscillator = ctx.createOscillator();
  const humGain = ctx.createGain();
  oscillator.type = "sine";
  oscillator.frequency.value = 73;
  humGain.gain.value = 0.012;
  oscillator.connect(humGain);
  humGain.connect(bus);
  source.start();
  oscillator.start();
  apartmentAmbience = { source, oscillator, bus };
}

/** Soft, distinct footfalls for the two characters while walking around the apartment. */
export function footstep(who: "alina" | "sasha"): void {
  if (!ctx || !master || !effectsEnabled || document.hidden) return;
  const at = ctx.currentTime + 0.005;
  const base = who === "alina" ? 142 : 108;
  tone(master, "sine", base, at, 0.055, who === "alina" ? 0.055 : 0.065);
  tone(master, "triangle", base * 2.2, at + 0.008, 0.022, 0.018);
}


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

export type Sfx = "blip" | "pick" | "spark" | "type" | "purr" | "meow" | "miss" | "win" | "lose" | "page" | "door";

const SFX_NOTES: Partial<Record<Sfx, string[]>> = {
  type: ["D5"],
  blip: ["E5"],
  pick: ["C6", "G6"],
  spark: ["C6", "E6", "G6", "C7"],
  win: ["C5", "E5", "G5", "C6", "E6", "G6"],
  lose: ["E4", "C4", "A3"],
  page: ["A4", "E5"],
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
  if (kind === "miss") {
    glide("square", 220, 110, start, 0.16, 0.12);
    return;
  }
  (SFX_NOTES[kind] ?? []).forEach((note, i) => {
    if (master) tone(master, kind === "spark" || kind === "win" ? "triangle" : "square", freq(note), start + i * 0.06, kind === "type" ? 0.025 : 0.09, kind === "type" ? 0.025 : 0.16);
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

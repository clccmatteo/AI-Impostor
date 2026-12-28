// Every sound is synthesised, there are no audio files.
let ctx: AudioContext | null = null;
let out: GainNode | null = null;
let muted = false;

/** Call from a click: browsers only allow audio after a gesture. */
export function openSound() {
  if (!ctx) {
    ctx = new AudioContext();
    out = ctx.createGain();
    out.gain.value = 0.5;
    out.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
  }
  void ctx.resume();
}

export function setMuted(value: boolean) { muted = value; }

function tone(from: number, to: number, length: number, level: number, type: OscillatorType = "sine", delay = 0) {
  if (!ctx || !out || muted) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + length);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(level, t + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(out);
  osc.start(t);
  osc.stop(t + length + 0.02);
}

function paper(level: number) {
  if (!ctx || !out || muted) return;
  const length = 0.07;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const band = ctx.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = 2100;
  const gain = ctx.createGain();
  gain.gain.value = level;
  src.connect(band).connect(gain).connect(out);
  src.start();
}

export const sound = {
  card: () => paper(0.9),
  token: () => { tone(320, 150, 0.09, 0.4, "triangle"); paper(0.25); },
  yourTurn: () => { tone(520, 520, 0.12, 0.16, "triangle"); tone(780, 780, 0.2, 0.16, "triangle", 0.1); },
  /** A few syllables, pitched per seat. */
  voice: (seat: number) => {
    const base = 150 + seat * 34;
    for (let i = 0; i < 3; i++) tone(base * (1 + Math.random() * 0.35), base * (0.9 + Math.random() * 0.4), 0.08, 0.13, "triangle", i * 0.085);
  },
  win: () => [392, 494, 587, 784].forEach((f, i) => tone(f, f, 0.35, 0.16, "triangle", i * 0.11)),
  lose: () => [330, 294, 247].forEach((f, i) => tone(f, f * 0.97, 0.4, 0.16, "triangle", i * 0.16)),
};

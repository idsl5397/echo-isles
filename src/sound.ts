/** 所有音效都用 Web Audio 即時合成，沒有外部音檔，也就沒有授權問題 */
import type { SoundId } from './content';

let ctx: AudioContext | null = null;
let enabled = false;

export function setSound(on: boolean) {
  enabled = on;
  if (on) {
    ctx ??= new AudioContext();
    void ctx.resume();
  }
}

export const soundEnabled = () => enabled;

function envelope(at: number, peak: number, attack: number, decay: number) {
  const g = ctx!.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(peak, at + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay);
  g.connect(ctx!.destination);
  return g;
}

function tone(at: number, from: number, to: number, dur: number, peak: number, type: OscillatorType = 'sine') {
  const o = ctx!.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(from, at);
  o.frequency.exponentialRampToValueAtTime(to, at + dur);
  o.connect(envelope(at, peak, 0.01, dur));
  o.start(at);
  o.stop(at + dur + 0.05);
}

function noise(at: number, dur: number, freq: number, peak: number, type: BiquadFilterType = 'lowpass') {
  const buffer = ctx!.createBuffer(1, Math.ceil(ctx!.sampleRate * dur), ctx!.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx!.createBufferSource();
  src.buffer = buffer;
  const filter = ctx!.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = freq;
  src.connect(filter).connect(envelope(at, peak, 0.005, dur));
  src.start(at);
}

const recipes: Partial<Record<SoundId | 'fridge' | 'click', (t: number) => void>> = {
  wind: (t) => {
    noise(t, 1.8, 420, 0.3);
    noise(t + 0.5, 1.4, 900, 0.12, 'bandpass');
  },
  birds: (t) => [0, 0.16, 0.5, 0.64, 0.78].forEach((d, i) => tone(t + d, 2400 + (i % 2) * 500, 3600, 0.09, 0.16)),
  popcorn: (t) => {
    noise(t + 0.25, 0.06, 2400, 0.5, 'bandpass');
    tone(t + 0.25, 260, 900, 0.09, 0.4);
    noise(t + 0.6, 0.04, 3200, 0.2, 'bandpass');
  },
  steps: (t) => [0, 0.28, 0.56].forEach((d, i) => noise(t + d, 0.08, 700 - i * 60, 0.5)),
  coffee: (t) => {
    noise(t, 1.4, 500, 0.18);
    for (let i = 0; i < 9; i++) tone(t + 0.15 + i * 0.13, 180 + Math.random() * 160, 420, 0.07, 0.12);
  },
  snore: (t) => [0, 1.3].forEach((d) => {
    tone(t + d, 95, 70, 0.6, 0.18, 'sawtooth');
    tone(t + d + 0.7, 420, 620, 0.35, 0.04);
  }),
  fridge: (t) => {
    noise(t, 0.1, 900, 0.4);
    tone(t + 0.08, 110, 110, 0.9, 0.08, 'triangle');
  },
  click: (t) => noise(t, 0.03, 1800, 0.25, 'bandpass'),
};

export function play(id: SoundId | 'fridge' | 'click') {
  if (!enabled || !ctx) return;
  recipes[id]?.(ctx.currentTime + 0.01);
}

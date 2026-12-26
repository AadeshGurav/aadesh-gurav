/** Engine, wind and air-brake sound, made on the spot from noise. The music stays in drive/audio.ts. */

import { blast } from "./blast.ts";

export interface Roar {
  start(): void;
  /** 0 is silent, 1 is full. */
  setVolume(volume: number): void;
  update(now: { speed: number; throttle: number; afterburner: number; brake: number; running: boolean }): void;
  /** Windows breaking, 0 to 1 for how loud. */
  glass(loud: number): void;
  /** The jet hitting land, or water if `wet`. */
  crash(wet: boolean): void;
  /** The wing going through a tree. */
  knock(): void;
  /** Tyres meeting the ground, 0 to 1 for how loud. */
  tyres(loud: number): void;
  /** The motors that move the gear or the flaps. */
  motor(part: "gear" | "flaps"): void;
  /** Two short warning beeps, repeated for as long as it keeps being called. */
  alarm(): void;
  dispose(): void;
}

export function createRoar(): Roar {
  let ctx: AudioContext | null = null;
  let volume = 1;
  let lit = false;
  let set: ((now: Parameters<Roar["update"]>[0]) => void) | null = null;
  let master: GainNode | null = null;
  let crack: ((loud: number) => void) | null = null;
  let bang: GainNode | null = null;
  let squeal: ((loud: number) => void) | null = null;
  let whirr: Roar["motor"] | null = null;
  let nextAlarm = 0;

  const build = (audio: AudioContext) => {
    const seconds = 3;
    const hiss = audio.createBuffer(1, audio.sampleRate * seconds, audio.sampleRate);
    const data = hiss.getChannelData(0);
    let deep = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      deep = (deep + 0.035 * white) / 1.035;
      data[i] = deep * 5 + white * 0.12;
    }
    const out = audio.createGain();
    out.gain.value = 0;
    const limit = audio.createDynamicsCompressor();
    out.connect(limit).connect(audio.destination);
    master = out;
    // The engine dies with the jet, so the crash has its own way out.
    bang = audio.createGain();
    bang.gain.value = volume;
    bang.connect(limit);

    const layer = (type: BiquadFilterType, hz: number, q: number) => {
      const source = audio.createBufferSource();
      source.buffer = hiss;
      source.loop = true;
      const filter = audio.createBiquadFilter();
      filter.type = type;
      filter.frequency.value = hz;
      filter.Q.value = q;
      const gain = audio.createGain();
      gain.gain.value = 0;
      source.connect(filter).connect(gain).connect(out);
      source.start(0, Math.random() * seconds);
      return { source, filter, gain };
    };
    const engine = layer("lowpass", 260, 0.6);
    const burner = layer("lowpass", 900, 0.9);
    const wind = layer("bandpass", 900, 0.7);
    const buffet = layer("bandpass", 95, 1.4);
    const whine = audio.createOscillator();
    whine.type = "triangle";
    const whineGain = audio.createGain();
    whineGain.gain.value = 0;
    whine.connect(whineGain).connect(out);
    whine.start();

    const thump = () => {
      const boom = audio.createOscillator();
      const gain = audio.createGain();
      const t = audio.currentTime;
      boom.frequency.setValueAtTime(92, t);
      boom.frequency.exponentialRampToValueAtTime(30, t + 0.45);
      gain.gain.setValueAtTime(0.9, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
      boom.connect(gain).connect(out);
      boom.start(t);
      boom.stop(t + 0.75);
    };

    let quiet = 0;
    crack = (loud) => {
      const t = audio.currentTime;
      if (t < quiet || !volume) return;
      quiet = t + 0.09;
      const source = audio.createBufferSource();
      source.buffer = hiss;
      source.playbackRate.value = 1.6 + Math.random();
      const sharp = audio.createBiquadFilter();
      sharp.type = "highpass";
      sharp.frequency.value = 3200;
      const gain = audio.createGain();
      gain.gain.setValueAtTime(2.6 * loud, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      source.connect(sharp).connect(gain).connect(out);
      source.start(t, Math.random() * 2, 0.55);
      // Falling pieces ring at random high notes.
      for (let i = 0; i < 7; i++) {
        const ping = audio.createOscillator();
        const ring = audio.createGain();
        const at = t + 0.03 + Math.random() * 0.6;
        ping.frequency.value = 2400 + Math.random() * 5200;
        ring.gain.setValueAtTime(0, t);
        ring.gain.setValueAtTime(0.07 * loud, at);
        ring.gain.exponentialRampToValueAtTime(0.0004, at + 0.16);
        ping.connect(ring).connect(out);
        ping.start(at);
        ping.stop(at + 0.18);
      }
    };

    const thud = (at: number, loud: number) => {
      const boom = audio.createOscillator();
      const gain = audio.createGain();
      boom.frequency.setValueAtTime(110, at);
      boom.frequency.exponentialRampToValueAtTime(38, at + 0.16);
      gain.gain.setValueAtTime(0, audio.currentTime);
      gain.gain.setValueAtTime(loud, at);
      gain.gain.exponentialRampToValueAtTime(0.001, at + 0.28);
      boom.connect(gain).connect(out);
      boom.start(at);
      boom.stop(at + 0.3);
    };
    squeal = (loud) => {
      const t = audio.currentTime;
      const source = audio.createBufferSource();
      source.buffer = hiss;
      const tone = audio.createBiquadFilter();
      tone.type = "bandpass";
      tone.Q.value = 5;
      tone.frequency.setValueAtTime(1900, t);
      tone.frequency.exponentialRampToValueAtTime(900, t + 0.22);
      const gain = audio.createGain();
      gain.gain.setValueAtTime(5 * loud, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      source.connect(tone).connect(gain).connect(out);
      source.start(t, Math.random() * 2, 0.3);
      thud(t, 0.5 + 0.9 * loud);
    };
    whirr = (part) => {
      const t = audio.currentTime;
      const long = part === "gear" ? 1.3 : 0.9;
      const spin = audio.createOscillator();
      spin.type = "sawtooth";
      spin.frequency.setValueAtTime(90, t);
      spin.frequency.linearRampToValueAtTime(part === "gear" ? 205 : 270, t + 0.18);
      const soft = audio.createBiquadFilter();
      soft.type = "lowpass";
      soft.frequency.value = 900;
      const gain = audio.createGain();
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(part === "gear" ? 0.13 : 0.08, t + 0.1);
      gain.gain.setValueAtTime(part === "gear" ? 0.13 : 0.08, t + long - 0.08);
      gain.gain.linearRampToValueAtTime(0, t + long);
      spin.connect(soft).connect(gain).connect(out);
      spin.start(t);
      spin.stop(t + long);
      if (part === "gear") thud(t + long, 0.8);
    };

    set = ({ speed, throttle, afterburner, brake, running }) => {
      const t = audio.currentTime;
      const to = (param: AudioParam, value: number, ease = 0.08) => param.setTargetAtTime(value, t, ease);
      const rush = Math.min(1, speed / 400);
      to(out.gain, running ? 0.55 * volume : 0, 0.12);
      to(engine.gain.gain, 0.16 + throttle * 0.3);
      to(engine.filter.frequency, 170 + throttle * 420);
      to(burner.gain.gain, afterburner * 0.95, 0.05);
      to(burner.filter.frequency, 380 + afterburner * 1500);
      to(burner.source.playbackRate, 0.8 + afterburner * 0.35);
      to(wind.gain.gain, rush * rush * 0.7 + brake * 0.35 * rush);
      to(wind.filter.frequency, 500 + rush * 1900);
      to(buffet.gain.gain, brake * Math.min(1, speed / 150) * 1.5 * (0.75 + 0.25 * Math.sin(t * 60)), 0.03);
      to(whine.frequency, 700 + throttle * 1500 + afterburner * 260, 0.2);
      to(whineGain.gain, 0.006 + throttle * 0.012);
      if (afterburner > 0.2 && !lit && volume && running) thump();
      lit = afterburner > 0.2;
    };
  };

  return {
    start() {
      try {
        if (!ctx) build((ctx = new AudioContext()));
        if (ctx.state === "suspended") void ctx.resume().catch(() => {});
      } catch {
        // Sound is extra: some browsers refuse it, and the game carries on silently.
      }
    },
    setVolume(next) {
      volume = next;
      if (ctx && master && !volume) master.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
      if (ctx) bang?.gain.setTargetAtTime(volume, ctx.currentTime, 0.05);
    },
    update: (now) => set?.(now),
    glass: (loud) => crack?.(loud),
    tyres: (loud) => void (volume && squeal?.(loud)),
    alarm() {
      if (!ctx || !master || !volume || ctx.currentTime < nextAlarm) return;
      nextAlarm = ctx.currentTime + 0.75;
      for (const at of [0, 0.16]) {
        const beep = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = ctx.currentTime + at;
        beep.type = "square";
        beep.frequency.value = 1050;
        gain.gain.setValueAtTime(0, ctx.currentTime);
        gain.gain.setValueAtTime(0.05, t);
        gain.gain.setValueAtTime(0, t + 0.09);
        beep.connect(gain).connect(master);
        beep.start(t);
        beep.stop(t + 0.1);
      }
    },
    motor: (part) => void (volume && whirr?.(part)),
    knock() {
      if (!ctx || !bang || !volume) return;
      const t = ctx.currentTime;
      const thud = ctx.createOscillator();
      const gain = ctx.createGain();
      thud.type = "triangle";
      thud.frequency.setValueAtTime(210, t);
      thud.frequency.exponentialRampToValueAtTime(55, t + 0.16);
      gain.gain.setValueAtTime(0.9, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      thud.connect(gain).connect(bang);
      thud.start(t);
      thud.stop(t + 0.32);
      crack?.(0.35); // snapping twigs are close to breaking glass, only quieter
    },
    crash(wet) {
      if (ctx && bang && volume) blast(ctx, bang, wet);
    },
    dispose() {
      set = crack = null;
      void ctx?.close().catch(() => {});
      ctx = null;
    },
  };
}

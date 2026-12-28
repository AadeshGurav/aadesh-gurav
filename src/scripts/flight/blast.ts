/**
 * The sound of the jet hitting land or water, built from layers the way film crashes are: a sharp crack, a deep boom,
 * a roar of torn air that turns dull as it rolls off the hills, falling metal, and fire. Water swaps the last two for a
 * heavy splash that rains back down.
 */

/** Plays into `to` and returns how many seconds it lasts. */
export function blast(audio: BaseAudioContext, to: AudioNode, wet: boolean): number {
  const start = audio.currentTime + 0.01;
  const any = (lo: number, hi: number) => lo + Math.random() * (hi - lo);
  const buffer = (seconds: number, fill: (t: number) => number) => {
    const made = audio.createBuffer(1, Math.ceil(seconds * audio.sampleRate), audio.sampleRate);
    const data = made.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = fill(i / audio.sampleRate);
    return made;
  };
  const hiss = buffer(3, () => Math.random() * 2 - 1);

  const out = audio.createGain();
  out.gain.value = 0.9;
  out.connect(to);
  // Open country: no walls, but the hills and houses send the bang back late, dull and long.
  let dull = 0;
  const echo = audio.createConvolver();
  echo.buffer = buffer(3.4, (t) => {
    dull += (Math.random() * 2 - 1 - dull) * Math.max(0.05, 0.5 * Math.exp(-t * 2));
    const slap = [0.29, 0.52, 0.88].reduce((sum, at, i) => sum + (t > at ? Math.exp(-(t - at) * 14) * (0.8 - i * 0.2) : 0), 0);
    return dull * (Math.exp(-t * 1.5) * 0.6 + slap);
  });
  const far = audio.createGain();
  far.gain.value = 0.5;
  out.connect(echo).connect(far).connect(to);
  // Pushed hard, like a microphone too close to it. This also adds the higher notes that small phone speakers can play.
  const push = (hard: number, loud: number) => {
    const shaper = audio.createWaveShaper();
    shaper.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh(((i - 512) / 512) * hard) * loud);
    shaper.connect(out);
    return shaper;
  };
  const drive = push(3.2, 0.85);
  const deep = push(6, 0.34);

  const fade = (gain: AudioParam, at: number, loud: number, rise: number, seconds: number) => {
    gain.setValueAtTime(0, start);
    gain.setValueAtTime(0.0001, at);
    gain.exponentialRampToValueAtTime(loud, at + rise);
    gain.exponentialRampToValueAtTime(0.0002, at + seconds);
  };
  const air = (after: number, loud: number, seconds: number, type: BiquadFilterType, from: number, down: number, into: AudioNode, rise = 0.004, q = 0.7) => {
    const at = start + after;
    const source = audio.createBufferSource();
    source.buffer = hiss;
    source.loop = true;
    const filter = audio.createBiquadFilter();
    filter.type = type;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(from, at);
    filter.frequency.exponentialRampToValueAtTime(down, at + seconds * 0.8);
    const gain = audio.createGain();
    fade(gain.gain, at, loud, rise, seconds);
    source.connect(filter).connect(gain).connect(into);
    source.start(at, Math.random() * 2);
    source.stop(at + seconds + 0.05);
  };
  const tone = (after: number, loud: number, seconds: number, from: number, down: number, into: AudioNode, type: OscillatorType = "sine") => {
    const at = start + after;
    const osc = audio.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(down, at + seconds * 0.6);
    const gain = audio.createGain();
    fade(gain.gain, at, loud, 0.003, seconds);
    osc.connect(gain).connect(into);
    osc.start(at);
    osc.stop(at + seconds + 0.05);
  };

  if (wet) {
    air(0, 0.9, 0.12, "highpass", 900, 700, drive);
    tone(0, 1, 0.9, 140, 46, deep);
    air(0, 1.1, 1.5, "lowpass", 2600, 240, drive);
    // The column of water going up, then coming down as rain.
    air(0.08, 0.85, 2.3, "bandpass", 1500, 520, out, 0.25);
    air(0.9, 0.5, 3.6, "bandpass", 3400, 1500, out, 0.7, 0.5);
    for (let i = 0; i < 26; i++) tone(any(0.7, 3.2), any(0.02, 0.07), any(0.05, 0.14), any(260, 900), any(500, 1500), out);
    return 7;
  }

  air(0, 1.4, 0.07, "highpass", 1800, 1200, drive, 0.001);
  tone(0, 1, 1.3, 120, 40, deep);
  tone(0, 0.8, 0.45, 260, 90, deep, "triangle");
  air(0, 2.6, 2.4, "lowpass", 4800, 260, drive);
  air(0, 1.1, 1.6, "bandpass", 700, 240, drive, 0.01, 0.9);
  // Fuel goes up a moment after the hit, then again.
  for (const [after, loud] of [[0.24, 1], [0.62, 0.65], [1.15, 0.4]]) {
    air(after, loud * 1.8, 1.6, "lowpass", 2400, 210, drive, 0.03);
    tone(after, loud * 0.8, 0.8, 105, 42, deep);
  }
  // Metal bars and plates: each hit rings at the few notes a free bar has.
  for (let i = 0; i < 13; i++) {
    const after = 0.1 + 2.6 * Math.random() ** 1.4;
    const note = any(150, 760);
    const loud = any(0.05, 0.16) * (1 - after / 4);
    [1, 2.756, 5.404, 8.933].forEach((part, k) => tone(after + k * 0.001, loud / (k + 1), any(0.25, 0.9) / (1 + k * 0.6), note * part, note * part * 0.995, out));
    air(after, loud * 2, 0.05, "bandpass", 3200, 2200, out, 0.001);
  }
  // Fire: a low rush, and wood-like snaps over it.
  air(0.5, 0.5, 6, "lowpass", 520, 260, out, 0.6);
  for (let i = 0; i < 60; i++) air(any(0.8, 5.6), any(0.04, 0.2), any(0.012, 0.04), "highpass", any(1200, 4200), 1000, out, 0.001);
  return 8;
}

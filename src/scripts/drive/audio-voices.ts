/**
 * Transient musical synth voices (warm detuned pad, sub-bass, marimba/glass-bell arp)
 * and one-shot SFX (pentatonic ring chimes, celestial station chord).
 */

import {
  STEPS_PER_CHORD,
  STEP_DURATION_SEC,
  getRingChimeFrequencies,
  getStationChordFrequencies,
  midiToHz,
  type ChordVoicing,
} from "./audio-theory.ts";

export interface AudioVoiceTargets {
  musicBus: GainNode;
  sfxBus: GainNode;
  padFilter: BiquadFilterNode;
  echoInput: GainNode;
}

export interface FlightAudioVoices {
  schedulePadChord(chord: ChordVoicing, time: number): void;
  scheduleSubBass(midi: number, time: number): void;
  scheduleArpNote(midi: number, velocity: number, pan: number, time: number): void;
  playRingChime(combo: number): void;
  playStationChord(): void;
}

function connectPanned(ctx: AudioContext, source: AudioNode, pan: number, dest: AudioNode): void {
  if (typeof ctx.createStereoPanner === "function") {
    const panner = ctx.createStereoPanner();
    panner.pan.value = pan;
    source.connect(panner);
    panner.connect(dest);
    return;
  }
  source.connect(dest);
}

function createEchoSend(ctx: AudioContext, amount: number, echoInput: GainNode): GainNode {
  const send = ctx.createGain();
  send.gain.value = amount;
  send.connect(echoInput);
  return send;
}

export function createFlightAudioVoices(ctx: AudioContext, targets: AudioVoiceTargets): FlightAudioVoices {
  const { musicBus, sfxBus, padFilter, echoInput } = targets;

  return {
    schedulePadChord(chord: ChordVoicing, time: number): void {
      const duration = STEPS_PER_CHORD * STEP_DURATION_SEC;
      const tail = 1.15;
      const level = 0.055;

      for (const midi of chord.padMidi) {
        const freq = midiToHz(midi);
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, time);
        env.gain.linearRampToValueAtTime(level, time + 0.85);
        env.gain.setValueAtTime(level * 0.9, time + duration - 0.15);
        env.gain.exponentialRampToValueAtTime(0.0001, time + duration + tail);
        env.connect(padFilter);

        for (const detune of [-5.5, 5.5]) {
          const osc = ctx.createOscillator();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(freq, time);
          osc.detune.setValueAtTime(detune, time);
          osc.connect(env);
          osc.start(time);
          osc.stop(time + duration + tail + 0.04);
        }
      }
    },

    scheduleSubBass(midi: number, time: number): void {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(midiToHz(midi), time);

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(175, time);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(0.24, time + 0.025);
      env.gain.exponentialRampToValueAtTime(0.0001, time + 0.58);

      osc.connect(filter);
      filter.connect(env);
      env.connect(musicBus);
      osc.start(time);
      osc.stop(time + 0.62);
    },

    scheduleArpNote(midi: number, velocity: number, pan: number, time: number): void {
      const freq = midiToHz(midi);
      const peak = 0.095 * velocity;

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(peak, time + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, time + 0.55);

      const carrier = ctx.createOscillator();
      carrier.type = "sine";
      carrier.frequency.setValueAtTime(freq, time);
      carrier.connect(env);

      // Soft marimba/glass-bell octave transient.
      const partialGain = ctx.createGain();
      partialGain.gain.setValueAtTime(0.0001, time);
      partialGain.gain.linearRampToValueAtTime(peak * 0.28, time + 0.004);
      partialGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.11);

      const partial = ctx.createOscillator();
      partial.type = "sine";
      partial.frequency.setValueAtTime(freq * 2, time);
      partial.connect(partialGain);

      connectPanned(ctx, env, pan, musicBus);
      connectPanned(ctx, partialGain, pan, musicBus);
      env.connect(createEchoSend(ctx, 0.42, echoInput));

      carrier.start(time);
      partial.start(time);
      carrier.stop(time + 0.6);
      partial.stop(time + 0.15);
    },

    playRingChime(combo: number): void {
      const { fundamentalHz, overtoneHz, shimmerHz } = getRingChimeFrequencies(combo);
      const now = ctx.currentTime;
      const pan = ((Math.max(0, combo) % 5) - 2) * 0.14;
      const echoSend = createEchoSend(ctx, 0.45, echoInput);

      const partials: Array<[number, number, number]> = [
        [fundamentalHz, 0.14, 0.85],
        [overtoneHz, 0.06, 0.55],
        [shimmerHz, 0.025, 0.3],
      ];

      for (const [freq, level, dur] of partials) {
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now);

        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(level, now + 0.006);
        env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        osc.connect(env);
        connectPanned(ctx, env, pan, sfxBus);
        env.connect(echoSend);
        osc.start(now);
        osc.stop(now + dur + 0.04);
      }
    },

    playStationChord(): void {
      const freqs = getStationChordFrequencies();
      const now = ctx.currentTime;
      const echoSend = createEchoSend(ctx, 0.5, echoInput);

      freqs.forEach((freq, idx) => {
        const start = now + idx * 0.042;
        const dur = 2.4;

        const osc = ctx.createOscillator();
        osc.type = idx % 2 === 0 ? "triangle" : "sine";
        osc.frequency.setValueAtTime(freq, start);

        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(1600, start);

        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, start);
        env.gain.linearRampToValueAtTime(0.065, start + 0.18);
        env.gain.exponentialRampToValueAtTime(0.0001, start + dur);

        osc.connect(filter);
        filter.connect(env);
        connectPanned(ctx, env, (idx - 2) * 0.16, sfxBus);
        env.connect(echoSend);
        osc.start(start);
        osc.stop(start + dur + 0.05);
      });
    },
  };
}

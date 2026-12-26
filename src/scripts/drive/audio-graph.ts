/**
 * Persistent Web Audio routing graph: master compressor/gain, stereo ping-pong echo,
 * pad LFO filter bus, and continuous aerodynamic wind/turbine/sea-skim nodes.
 */

import { STEP_DURATION_SEC, type AerodynamicAudioParams } from "./audio-theory.ts";
import { createFlightAudioVoices, type FlightAudioVoices } from "./audio-voices.ts";

export interface FlightAudioGraph extends FlightAudioVoices {
  syncMasterGain(targetGain: number): void;
  applyAerodynamics(params: AerodynamicAudioParams): void;
  dispose(): void;
}

function createPinkNoiseBuffer(ctx: AudioContext, seconds = 3): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);

  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99765 * b0 + white * 0.099046;
    b1 = 0.963 * b1 + white * 0.2965164;
    b2 = 0.57 * b2 + white * 1.0526913;
    data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.16;
  }
  return buffer;
}

export function buildFlightAudioGraph(ctx: AudioContext, musicOnly = false): FlightAudioGraph {
  const stoppables: Array<{ stop: () => void; disconnect: () => void }> = [];
  const disconnectables: AudioNode[] = [];

  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -16;
  compressor.knee.value = 18;
  compressor.ratio.value = 3;
  compressor.attack.value = 0.02;
  compressor.release.value = 0.25;

  const masterGain = ctx.createGain();
  masterGain.gain.value = 0;

  const musicBus = ctx.createGain();
  musicBus.gain.value = 0.56;

  const sfxBus = ctx.createGain();
  sfxBus.gain.value = 0.78;

  const flightBus = ctx.createGain();
  flightBus.gain.value = musicOnly ? 0 : 0.65;

  musicBus.connect(compressor);
  sfxBus.connect(compressor);
  flightBus.connect(compressor);
  compressor.connect(masterGain);
  masterGain.connect(ctx.destination);
  disconnectables.push(compressor, masterGain, musicBus, sfxBus, flightBus);

  // Stereo ping-pong delay network for marimba arps, chimes, and beacon chords.
  const echoInput = ctx.createGain();
  echoInput.gain.value = 1;
  const delayL = ctx.createDelay(1.5);
  const delayR = ctx.createDelay(1.5);
  delayL.delayTime.value = STEP_DURATION_SEC;
  delayR.delayTime.value = STEP_DURATION_SEC * 1.5;

  const dampL = ctx.createBiquadFilter();
  dampL.type = "lowpass";
  dampL.frequency.value = 2200;
  const dampR = ctx.createBiquadFilter();
  dampR.type = "lowpass";
  dampR.frequency.value = 1850;

  const fbL = ctx.createGain();
  fbL.gain.value = 0.34;
  const fbR = ctx.createGain();
  fbR.gain.value = 0.32;

  const merger = ctx.createChannelMerger(2);
  const echoReturn = ctx.createGain();
  echoReturn.gain.value = 0.38;

  echoInput.connect(delayL);
  delayL.connect(dampL);
  dampL.connect(fbL);
  fbL.connect(delayR);
  delayR.connect(dampR);
  dampR.connect(fbR);
  fbR.connect(delayL);
  dampL.connect(merger, 0, 0);
  dampR.connect(merger, 0, 1);
  merger.connect(echoReturn);
  echoReturn.connect(musicBus);
  disconnectables.push(echoInput, delayL, delayR, dampL, dampR, fbL, fbR, merger, echoReturn);

  // Warm low-pass pad bus with slow LFO filter sweep.
  const padFilter = ctx.createBiquadFilter();
  padFilter.type = "lowpass";
  padFilter.frequency.value = 780;
  padFilter.Q.value = 0.85;
  padFilter.connect(musicBus);
  const padEchoSend = ctx.createGain();
  padEchoSend.gain.value = 0.16;
  padFilter.connect(padEchoSend);
  padEchoSend.connect(echoInput);

  const padLfo = ctx.createOscillator();
  padLfo.type = "sine";
  padLfo.frequency.value = 0.09;
  const padLfoGain = ctx.createGain();
  padLfoGain.gain.value = 300;
  padLfo.connect(padLfoGain);
  padLfoGain.connect(padFilter.frequency);
  padLfo.start();
  stoppables.push(padLfo);
  disconnectables.push(padFilter, padEchoSend, padLfoGain);

  // Continuous aerodynamic wind, sea-skim spray, and warm turbine hum.
  const windSource = ctx.createBufferSource();
  windSource.buffer = createPinkNoiseBuffer(ctx, 3);
  windSource.loop = true;

  const windFilter = ctx.createBiquadFilter();
  windFilter.type = "lowpass";
  windFilter.frequency.value = 240;
  windFilter.Q.value = 0.65;
  const windGain = ctx.createGain();
  windGain.gain.value = 0;

  windSource.connect(windFilter);
  windFilter.connect(windGain);
  windGain.connect(flightBus);

  const seaFilter = ctx.createBiquadFilter();
  seaFilter.type = "bandpass";
  seaFilter.frequency.value = 720;
  seaFilter.Q.value = 0.85;
  const seaSkimGain = ctx.createGain();
  seaSkimGain.gain.value = 0;

  windSource.connect(seaFilter);
  seaFilter.connect(seaSkimGain);
  seaSkimGain.connect(flightBus);
  windSource.start();
  stoppables.push(windSource);
  disconnectables.push(windFilter, windGain, seaFilter, seaSkimGain);

  const turbineOscLow = ctx.createOscillator();
  turbineOscLow.type = "sine";
  turbineOscLow.frequency.value = 58;
  const turbineOscHigh = ctx.createOscillator();
  turbineOscHigh.type = "triangle";
  turbineOscHigh.frequency.value = 116;

  const turbineLowGain = ctx.createGain();
  turbineLowGain.gain.value = 0.72;
  const turbineHighGain = ctx.createGain();
  turbineHighGain.gain.value = 0.28;

  const turbineFilter = ctx.createBiquadFilter();
  turbineFilter.type = "lowpass";
  turbineFilter.frequency.value = 220;
  const turbineGain = ctx.createGain();
  turbineGain.gain.value = 0;

  turbineOscLow.connect(turbineLowGain);
  turbineOscHigh.connect(turbineHighGain);
  turbineLowGain.connect(turbineFilter);
  turbineHighGain.connect(turbineFilter);
  turbineFilter.connect(turbineGain);
  turbineGain.connect(flightBus);
  turbineOscLow.start();
  turbineOscHigh.start();
  stoppables.push(turbineOscLow, turbineOscHigh);
  disconnectables.push(turbineLowGain, turbineHighGain, turbineFilter, turbineGain);

  const voices = createFlightAudioVoices(ctx, { musicBus, sfxBus, padFilter, echoInput });

  return {
    ...voices,

    syncMasterGain(targetGain: number): void {
      masterGain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.12);
    },

    applyAerodynamics(params: AerodynamicAudioParams): void {
      const now = ctx.currentTime;
      windFilter.frequency.setTargetAtTime(params.windCutoffHz, now, 0.09);
      windGain.gain.setTargetAtTime(params.windGain, now, 0.09);
      seaSkimGain.gain.setTargetAtTime(params.seaSkimGain, now, 0.09);
      turbineOscLow.frequency.setTargetAtTime(params.turbineHz, now, 0.08);
      turbineOscHigh.frequency.setTargetAtTime(params.turbineHz * 2, now, 0.08);
      turbineGain.gain.setTargetAtTime(params.turbineGain, now, 0.09);
    },

    dispose(): void {
      for (const node of stoppables) {
        try {
          node.stop();
        } catch {
          // Ignore already stopped sources.
        }
        try {
          node.disconnect();
        } catch {
          // Ignore disconnect errors.
        }
      }
      stoppables.length = 0;

      for (const node of disconnectables) {
        try {
          node.disconnect();
        } catch {
          // Ignore disconnect errors.
        }
      }
      disconnectables.length = 0;
    },
  };
}

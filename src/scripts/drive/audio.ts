/**
 * Zero-dependency Web Audio API procedural night-flight soundtrack
 * and dynamic aircraft soundscape for Coastal Drive.
 */

import { buildFlightAudioGraph, type FlightAudioGraph } from "./audio-graph.ts";
import {
  STEPS_PER_CHORD,
  STEP_DURATION_SEC,
  computeAerodynamicParams,
  getArpEventForStep,
  getChordForStep,
  isSubBassBeat,
  type FlightAudioTelemetry,
} from "./audio-theory.ts";

export {
  CHORD_PROGRESSION,
  RING_PENTATONIC_MIDI,
  SOUNDTRACK_BPM,
  STATION_CHORD_MIDI,
  STEPS_PER_CHORD,
  STEP_DURATION_SEC,
  computeAerodynamicParams,
  getArpEventForStep,
  getChordForStep,
  getRingChimeFrequencies,
  getStationChordFrequencies,
  isSubBassBeat,
  midiToHz,
  type AerodynamicAudioParams,
  type ArpStepEvent,
  type ChordVoicing,
  type FlightAudioTelemetry,
  type RingChimeFrequencies,
} from "./audio-theory.ts";

export interface FlightAudio {
  unlockAndStart(): void;
  setMuted(muted: boolean): void;
  /** 0 is silent, 1 is full. */
  setVolume(volume: number): void;
  isMuted(): boolean;
  toggleMute(): boolean;
  updateTelemetry(telemetry: FlightAudioTelemetry): void;
  playRingChime(combo?: number): void;
  playStationChord(): void;
  dispose(): void;
}

const LOOKAHEAD_SEC = 0.22;
const SCHEDULER_INTERVAL_MS = 80;
const MASTER_VOLUME = 0.65;

type AudioCtxCtor = typeof AudioContext;

function resolveAudioContextCtor(): AudioCtxCtor | null {
  if (typeof window === "undefined") return null;
  const win = window as Window & {
    AudioContext?: AudioCtxCtor;
    webkitAudioContext?: AudioCtxCtor;
  };
  return win.AudioContext ?? win.webkitAudioContext ?? null;
}

/** With `musicOnly`, the wind and engine of the home page's game are left out. */
export function createFlightAudio(musicOnly = false): FlightAudio {
  let ctx: AudioContext | null = null;
  let graph: FlightAudioGraph | null = null;

  let muted = false;
  let volume = 1;
  let active = false;
  let disposed = false;
  let schedulerId: ReturnType<typeof setInterval> | null = null;
  let nextStepTime = 0;
  let currentStep = 0;
  let lastTelemetry: FlightAudioTelemetry = {
    speedRatio: 0,
    boosting: false,
    seaSkimming: false,
    active: false,
  };

  function syncMasterGain(): void {
    if (!ctx || !graph || disposed) return;
    graph.syncMasterGain(!muted && active ? MASTER_VOLUME * volume : 0);
  }

  function runScheduler(): void {
    if (!ctx || !graph || disposed || !active || ctx.state !== "running") return;
    if (nextStepTime < ctx.currentTime - 0.1) {
      nextStepTime = ctx.currentTime + 0.04;
    }

    while (nextStepTime < ctx.currentTime + LOOKAHEAD_SEC) {
      const chord = getChordForStep(currentStep);
      const stepInChord = currentStep % STEPS_PER_CHORD;

      if (stepInChord === 0) {
        graph.schedulePadChord(chord, nextStepTime);
      }
      if (isSubBassBeat(stepInChord)) {
        graph.scheduleSubBass(chord.bassMidi, nextStepTime);
      }
      const arp = getArpEventForStep(currentStep);
      if (arp) {
        graph.scheduleArpNote(arp.midi, arp.velocity, arp.pan, nextStepTime);
      }

      nextStepTime += STEP_DURATION_SEC;
      currentStep += 1;
    }
  }

  function updateTelemetry(telemetry: FlightAudioTelemetry): void {
    lastTelemetry = telemetry;
    const wasActive = active;
    active = telemetry.active;

    if (!ctx || !graph || disposed) return;
    if (!wasActive && active) {
      nextStepTime = ctx.currentTime + 0.05;
    }

    graph.applyAerodynamics(computeAerodynamicParams(telemetry));
    syncMasterGain();
  }

  function unlockAndStart(): void {
    if (disposed) return;
    const Ctor = resolveAudioContextCtor();
    if (!Ctor) return;

    try {
      if (!ctx) {
        ctx = new Ctor();
        graph = buildFlightAudioGraph(ctx, musicOnly);
        nextStepTime = ctx.currentTime + 0.05;
        updateTelemetry(lastTelemetry);
      }

      if (ctx.state === "suspended") {
        ctx.resume()
          .then(() => {
            if (!ctx || disposed) return;
            nextStepTime = Math.max(nextStepTime, ctx.currentTime + 0.04);
            syncMasterGain();
          })
          .catch(() => {});
      }

      if (schedulerId === null) {
        schedulerId = setInterval(runScheduler, SCHEDULER_INTERVAL_MS);
      }
      syncMasterGain();
    } catch {
      // AudioContext creation can fail under strict browser policies; degrade silently.
    }
  }

  return {
    unlockAndStart,
    setMuted(nextMuted: boolean): void {
      muted = Boolean(nextMuted);
      syncMasterGain();
    },
    setVolume(next: number): void {
      volume = next;
      syncMasterGain();
    },
    isMuted(): boolean {
      return muted;
    },
    toggleMute(): boolean {
      muted = !muted;
      if (!muted) unlockAndStart();
      syncMasterGain();
      return muted;
    },
    updateTelemetry,
    playRingChime(combo = 1): void {
      if (!ctx || !graph || disposed || muted || ctx.state !== "running") return;
      graph.playRingChime(combo);
    },
    playStationChord(): void {
      if (!ctx || !graph || disposed || muted || ctx.state !== "running") return;
      graph.playStationChord();
    },
    dispose(): void {
      if (disposed) return;
      disposed = true;

      if (schedulerId !== null) {
        clearInterval(schedulerId);
        schedulerId = null;
      }

      graph?.dispose();
      graph = null;

      if (ctx) {
        ctx.close().catch(() => {});
        ctx = null;
      }
    },
  };
}

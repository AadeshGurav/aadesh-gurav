/**
 * Pure music-theory, scale, chord-progression, and aerodynamic audio-mapping
 * math for the procedural night-flight soundtrack and aircraft soundscape.
 * Zero DOM or Web Audio dependencies so every formula is unit-testable in Node.
 */

export const SOUNDTRACK_BPM = 94;
export const STEPS_PER_BAR = 8; // Eighth-note resolution
export const BARS_PER_CHORD = 2;
export const STEPS_PER_CHORD = STEPS_PER_BAR * BARS_PER_CHORD;
export const STEP_DURATION_SEC = 60 / SOUNDTRACK_BPM / 2;

export interface ChordVoicing {
  name: string;
  bassMidi: number;
  padMidi: readonly number[];
  arpMidi: readonly number[];
}

export interface ArpStepEvent {
  midi: number;
  velocity: number;
  pan: number;
}

export interface RingChimeFrequencies {
  clampedCombo: number;
  fundamentalHz: number;
  overtoneHz: number;
  shimmerHz: number;
}

export interface FlightAudioTelemetry {
  speedRatio: number;
  boosting: boolean;
  seaSkimming: boolean;
  active: boolean;
}

export interface AerodynamicAudioParams {
  windCutoffHz: number;
  windGain: number;
  turbineHz: number;
  turbineGain: number;
  seaSkimGain: number;
  activeGain: number;
}

// Warm D Dorian / Fmaj9 atmospheric progression matching the Arabian Sea night mood.
export const CHORD_PROGRESSION: readonly ChordVoicing[] = [
  {
    name: "Dm9",
    bassMidi: 38, // D2
    padMidi: [50, 53, 60, 64, 69], // D3, F3, C4, E4, A4
    arpMidi: [62, 65, 69, 72, 74, 76, 77, 81], // D4..A5
  },
  {
    name: "Bbmaj7",
    bassMidi: 34, // Bb1
    padMidi: [46, 53, 57, 62, 65], // Bb2, F3, A3, D4, F4
    arpMidi: [62, 65, 69, 70, 74, 77, 81, 84], // D4..C6
  },
  {
    name: "Fmaj9",
    bassMidi: 41, // F2
    padMidi: [53, 57, 60, 64, 67], // F3, A3, C4, E4, G4
    arpMidi: [64, 65, 67, 69, 72, 76, 79, 81], // E4..A5
  },
  {
    name: "C6/9",
    bassMidi: 36, // C2
    padMidi: [48, 52, 57, 62, 67], // C3, E3, A3, D4, G4
    arpMidi: [62, 64, 67, 69, 72, 74, 76, 79], // D4..G5
  },
];

// D minor / F major pentatonic ring chime ladder (crystalline ascending bells).
export const RING_PENTATONIC_MIDI: readonly number[] = [
  74, // D5
  77, // F5
  79, // G5
  81, // A5
  84, // C6
  86, // D6
  89, // F6
  91, // G6
  93, // A6
  96, // C7
];

// Resonant stacked-fifth + 9th celestial chord for project island beacon discovery.
export const STATION_CHORD_MIDI: readonly number[] = [50, 57, 62, 69, 76]; // D3, A3, D4, A4, E5

// Sparse, breathing 16-step eighth-note arpeggio pattern (null = rest).
const ARP_PATTERN_INDICES: readonly (number | null)[] = [
  0, null, 2, 4, null, 3, 5, null,
  1, null, 4, 6, null, 5, 7, 3,
];

const ARP_VELOCITIES: readonly number[] = [
  0.72, 0, 0.56, 0.8, 0, 0.52, 0.68, 0,
  0.64, 0, 0.76, 0.88, 0, 0.58, 0.72, 0.48,
];

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function getChordForStep(stepIndex: number): ChordVoicing {
  const safeStep = Math.max(0, Math.floor(stepIndex));
  const chordIndex = Math.floor(safeStep / STEPS_PER_CHORD) % CHORD_PROGRESSION.length;
  return CHORD_PROGRESSION[chordIndex];
}

export function isSubBassBeat(stepWithinChord: number): boolean {
  const stepInBar = ((stepWithinChord % STEPS_PER_BAR) + STEPS_PER_BAR) % STEPS_PER_BAR;
  // Warm chill pulse on beat 1, the "and" of 2, and beat 4.
  return stepInBar === 0 || stepInBar === 3 || stepInBar === 6;
}

export function getArpEventForStep(stepIndex: number): ArpStepEvent | null {
  const safeStep = Math.max(0, Math.floor(stepIndex));
  const stepInChord = safeStep % STEPS_PER_CHORD;
  const noteSlot = ARP_PATTERN_INDICES[stepInChord];
  if (noteSlot === null) return null;

  const chord = getChordForStep(safeStep);
  const cycleIndex = Math.floor(safeStep / (STEPS_PER_CHORD * CHORD_PROGRESSION.length));
  // Subtle octave/color variation on alternate cycles keeps long flights fresh.
  const shiftedSlot = (noteSlot + (cycleIndex % 2 === 1 && stepInChord >= 8 ? 1 : 0)) % chord.arpMidi.length;
  const midi = chord.arpMidi[shiftedSlot];
  const velocity = ARP_VELOCITIES[stepInChord];
  const pan = ((stepInChord % 4) - 1.5) * 0.22; // Gentle -0.33 .. +0.33 stereo drift

  return { midi, velocity, pan };
}

export function getRingChimeFrequencies(combo: number): RingChimeFrequencies {
  const safeCombo = Number.isFinite(combo) ? Math.max(0, Math.floor(combo)) : 0;
  const clampedCombo = Math.min(safeCombo, RING_PENTATONIC_MIDI.length - 1);
  const fundamentalHz = midiToHz(RING_PENTATONIC_MIDI[clampedCombo]);

  return {
    clampedCombo,
    fundamentalHz,
    overtoneHz: fundamentalHz * 2,
    shimmerHz: fundamentalHz * 3,
  };
}

export function getStationChordFrequencies(): number[] {
  return STATION_CHORD_MIDI.map(midiToHz);
}

export function computeAerodynamicParams(telemetry: FlightAudioTelemetry): AerodynamicAudioParams {
  if (!telemetry.active) {
    return {
      windCutoffHz: 220,
      windGain: 0,
      turbineHz: 58,
      turbineGain: 0,
      seaSkimGain: 0,
      activeGain: 0,
    };
  }

  const speed = clampNumber(telemetry.speedRatio, 0, 1.5);
  const boostFactor = telemetry.boosting ? 1 : 0;
  const skimFactor = telemetry.seaSkimming ? 1 : 0;

  const windCutoffHz = 240 + speed * 920 + boostFactor * 520 + skimFactor * 180;
  const windGain = 0.016 + speed * 0.064 + boostFactor * 0.028;
  const turbineHz = 58 + speed * 52 + boostFactor * 22;
  const turbineGain = 0.012 + speed * 0.028 + boostFactor * 0.014;
  const seaSkimGain = skimFactor * (0.018 + Math.min(speed, 1.2) * 0.032);

  return {
    windCutoffHz,
    windGain,
    turbineHz,
    turbineGain,
    seaSkimGain,
    activeGain: 1,
  };
}

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CHORD_PROGRESSION,
  RING_PENTATONIC_MIDI,
  SOUNDTRACK_BPM,
  STEPS_PER_CHORD,
  STEP_DURATION_SEC,
  computeAerodynamicParams,
  createFlightAudio,
  getArpEventForStep,
  getChordForStep,
  getRingChimeFrequencies,
  getStationChordFrequencies,
  isSubBassBeat,
  midiToHz,
} from "./audio.ts";

test("midiToHz converts standard MIDI notes accurately", () => {
  assert.equal(midiToHz(69), 440);
  assert.equal(midiToHz(81), 880);
  assert.equal(midiToHz(57), 220);
  assert.ok(Math.abs(midiToHz(60) - 261.625565) < 0.001);
});

test("chord progression follows 94 BPM Dm9 -> Bbmaj7 -> Fmaj9 -> C6/9 cycle", () => {
  assert.equal(SOUNDTRACK_BPM, 94);
  assert.ok(Math.abs(STEP_DURATION_SEC - 60 / 94 / 2) < 1e-9);
  assert.deepEqual(
    CHORD_PROGRESSION.map((c) => c.name),
    ["Dm9", "Bbmaj7", "Fmaj9", "C6/9"],
  );

  assert.equal(getChordForStep(0).name, "Dm9");
  assert.equal(getChordForStep(STEPS_PER_CHORD - 1).name, "Dm9");
  assert.equal(getChordForStep(STEPS_PER_CHORD).name, "Bbmaj7");
  assert.equal(getChordForStep(STEPS_PER_CHORD * 2).name, "Fmaj9");
  assert.equal(getChordForStep(STEPS_PER_CHORD * 3).name, "C6/9");
  assert.equal(getChordForStep(STEPS_PER_CHORD * 4).name, "Dm9");
});

test("arpeggiator and sub-bass patterns provide musical spacing and valid bounds", () => {
  let activeNotes = 0;
  let rests = 0;

  for (let step = 0; step < STEPS_PER_CHORD; step++) {
    const arp = getArpEventForStep(step);
    const chord = getChordForStep(step);
    if (arp === null) {
      rests += 1;
    } else {
      activeNotes += 1;
      assert.ok(chord.arpMidi.includes(arp.midi), `step ${step} arp note ${arp.midi} belongs to chord`);
      assert.ok(arp.velocity > 0 && arp.velocity <= 1);
      assert.ok(arp.pan >= -1 && arp.pan <= 1);
    }
  }

  assert.ok(activeNotes >= 8 && rests >= 4, "arpeggio should have both notes and breathing rests");
  assert.equal(isSubBassBeat(0), true);
  assert.equal(isSubBassBeat(1), false);
  assert.equal(isSubBassBeat(3), true);
  assert.equal(isSubBassBeat(6), true);
});

test("ring chime frequencies ascend smoothly along the pentatonic ladder and clamp safely", () => {
  let prevHz = 0;
  for (let combo = 0; combo < RING_PENTATONIC_MIDI.length; combo++) {
    const chime = getRingChimeFrequencies(combo);
    assert.equal(chime.clampedCombo, combo);
    assert.ok(chime.fundamentalHz > prevHz, `combo ${combo} should ascend`);
    assert.ok(Math.abs(chime.overtoneHz - chime.fundamentalHz * 2) < 1e-6);
    assert.ok(Math.abs(chime.shimmerHz - chime.fundamentalHz * 3) < 1e-6);
    prevHz = chime.fundamentalHz;
  }

  const clampedHigh = getRingChimeFrequencies(99);
  assert.equal(clampedHigh.clampedCombo, RING_PENTATONIC_MIDI.length - 1);
  assert.equal(clampedHigh.fundamentalHz, prevHz);

  const safeNegative = getRingChimeFrequencies(-4);
  assert.equal(safeNegative.clampedCombo, 0);
  const safeNaN = getRingChimeFrequencies(Number.NaN);
  assert.equal(safeNaN.clampedCombo, 0);
});

test("station chord returns five ascending resonant fifths/ninths", () => {
  const freqs = getStationChordFrequencies();
  assert.equal(freqs.length, 5);
  for (let i = 1; i < freqs.length; i++) {
    assert.ok(freqs[i] > freqs[i - 1]);
  }
});

test("aerodynamic telemetry maps speed, boost, sea-skimming, and inactive ducking", () => {
  const paused = computeAerodynamicParams({
    speedRatio: 1,
    boosting: true,
    seaSkimming: true,
    active: false,
  });
  assert.equal(paused.activeGain, 0);
  assert.equal(paused.windGain, 0);
  assert.equal(paused.turbineGain, 0);
  assert.equal(paused.seaSkimGain, 0);

  const cruise = computeAerodynamicParams({
    speedRatio: 0.5,
    boosting: false,
    seaSkimming: false,
    active: true,
  });
  const boostSkim = computeAerodynamicParams({
    speedRatio: 1.0,
    boosting: true,
    seaSkimming: true,
    active: true,
  });

  assert.equal(cruise.activeGain, 1);
  assert.equal(cruise.seaSkimGain, 0);
  assert.ok(boostSkim.windCutoffHz > cruise.windCutoffHz);
  assert.ok(boostSkim.windGain > cruise.windGain);
  assert.ok(boostSkim.turbineHz > cruise.turbineHz);
  assert.ok(boostSkim.seaSkimGain > 0);
});

test("createFlightAudio degrades safely without Web Audio and manages mute/lifecycle cleanly", () => {
  const audio = createFlightAudio();
  assert.equal(audio.isMuted(), false);

  audio.unlockAndStart();
  audio.updateTelemetry({ speedRatio: 0.7, boosting: true, seaSkimming: false, active: true });
  audio.playRingChime(3);
  audio.playStationChord();

  audio.setMuted(true);
  assert.equal(audio.isMuted(), true);
  assert.equal(audio.toggleMute(), false);
  assert.equal(audio.isMuted(), false);

  audio.dispose();
  audio.dispose();
});

test("createFlightAudio builds graph on unlockAndStart and cleans up on dispose with mock AudioContext", () => {
  let contextsCreated = 0;
  let closedCount = 0;
  let oscillatorsStarted = 0;

  const makeParam = (initial = 0) => ({
    value: initial,
    setValueAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
    setTargetAtTime() {},
  });
  const makeNode = () => ({
    gain: makeParam(1),
    frequency: makeParam(440),
    detune: makeParam(0),
    Q: makeParam(1),
    delayTime: makeParam(0.3),
    pan: makeParam(0),
    threshold: makeParam(-16),
    knee: makeParam(18),
    ratio: makeParam(3),
    attack: makeParam(0.02),
    release: makeParam(0.25),
    type: "sine",
    loop: false,
    buffer: null as unknown,
    connect() {},
    disconnect() {},
    start() {
      oscillatorsStarted += 1;
    },
    stop() {},
  });

  class MockAudioContext {
    sampleRate = 48000;
    currentTime = 1;
    state = "running";
    destination = makeNode();
    constructor() {
      contextsCreated += 1;
    }
    createGain = makeNode;
    createBiquadFilter = makeNode;
    createDynamicsCompressor = makeNode;
    createDelay = makeNode;
    createChannelMerger = makeNode;
    createOscillator = makeNode;
    createBufferSource = makeNode;
    createStereoPanner = makeNode;
    createBuffer(_channels: number, length: number) {
      const channel = new Float32Array(length);
      return { getChannelData: () => channel };
    }
    resume() {
      return Promise.resolve();
    }
    close() {
      closedCount += 1;
      return Promise.resolve();
    }
  }

  const prevWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = { AudioContext: MockAudioContext };

  try {
    const audio = createFlightAudio();
    assert.equal(contextsCreated, 0, "AudioContext must remain lazy until unlockAndStart");

    audio.unlockAndStart();
    audio.unlockAndStart();
    assert.equal(contextsCreated, 1);

    audio.updateTelemetry({ speedRatio: 0.8, boosting: false, seaSkimming: true, active: true });
    const countBeforeSfx = oscillatorsStarted;
    audio.playRingChime(2);
    audio.playStationChord();
    assert.ok(oscillatorsStarted > countBeforeSfx);

    audio.dispose();
    assert.equal(closedCount, 1);
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = prevWindow;
    }
  }
});

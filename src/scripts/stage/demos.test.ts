import { test } from "node:test";
import assert from "node:assert/strict";
import { DEMOS, stepsReached } from "./demos.ts";
import { FORMATION_IDS, buildFormation, type FormationId } from "./formations.ts";

const DEMO_IDS = FORMATION_IDS.filter((id): id is Exclude<FormationId, "senderrr"> => id !== "senderrr");

test("every non-senderrr formation has a demo, and senderrr uses its composer instead", () => {
  assert.equal(DEMOS.senderrr, undefined);
  for (const id of DEMO_IDS) {
    assert.ok(DEMOS[id], `${id}: missing demo`);
  }
  assert.deepEqual(Object.keys(DEMOS).sort(), [...DEMO_IDS].sort());
});

test("every demo has strictly increasing step positions and valid phase bounds", () => {
  for (const id of DEMO_IDS) {
    const demo = DEMOS[id]!;
    assert.ok(demo.intro.trim().length > 0, `${id}: empty intro`);
    assert.ok(demo.steps.length > 0, `${id}: no steps`);
    assert.ok(demo.phases.length > 0, `${id}: no phases`);

    let prev = -1;
    for (const step of demo.steps) {
      assert.ok(step.at >= 0 && step.at <= 1, `${id}: step "${step.text}" out of [0, 1]`);
      assert.ok(step.at > prev, `${id}: step "${step.text}" (${step.at}) is not strictly after ${prev}`);
      assert.ok(step.text.trim().length > 0, `${id}: empty step text`);
      prev = step.at;
    }

    for (const phase of demo.phases) {
      assert.ok(phase.button.trim().length > 0, `${id}: empty phase button`);
      assert.ok(phase.start.trim().length > 0, `${id}: empty phase start`);
      assert.ok(phase.done.trim().length > 0, `${id}: empty phase done`);
      assert.ok(phase.to > 0 && phase.to <= 1, `${id}: phase "${phase.button}" to=${phase.to} out of (0, 1]`);
      if (phase.failed) {
        assert.ok(phase.failed.to > 0 && phase.failed.to < 1, `${id}: failed.to=${phase.failed.to} out of (0, 1)`);
        assert.ok(phase.failed.to < phase.to, `${id}: failed.to=${phase.failed.to} must be < phase.to=${phase.to}`);
        assert.ok(phase.failed.done.trim().length > 0, `${id}: empty failed.done`);
      }
    }
  }
});

test("every phase stop separates lit from unlit formation points and advances steps", () => {
  for (const id of DEMO_IDS) {
    const demo = DEMOS[id]!;
    const { order } = buildFormation(id);

    const expectedAtZero = demo.steps.filter((s) => s.at === 0).length;
    assert.equal(stepsReached(demo, 0), expectedAtZero, `${id}: stepsReached at 0`);
    assert.equal(stepsReached(demo, 1), demo.steps.length, `${id}: stepsReached at 1`);
    demo.steps.forEach((step, index) => {
      assert.equal(stepsReached(demo, step.at), index + 1, `${id}: step "${step.text}" unreachable`);
    });

    for (const phase of demo.phases) {
      const stops = phase.failed ? [phase.to, phase.failed.to] : [phase.to];
      for (const stop of stops) {
        let lit = 0;
        let unlit = 0;
        for (let i = 0; i < order.length; i++) {
          if (order[i] <= stop) lit += 1;
          else unlit += 1;
        }
        assert.ok(lit > 0, `${id}: stop=${stop} lights zero points`);
        if (stop < 1) {
          assert.ok(unlit > 0, `${id}: stop=${stop} leaves zero unlit points`);
          const atStop = stepsReached(demo, stop);
          assert.ok(atStop > expectedAtZero, `${id}: stop=${stop} does not advance past 0`);
          assert.ok(atStop < demo.steps.length, `${id}: stop=${stop} already reaches all steps`);
        } else {
          assert.equal(stepsReached(demo, stop), demo.steps.length, `${id}: full stop does not reach all steps`);
        }
      }
    }
  }
});

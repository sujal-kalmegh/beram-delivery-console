import test from "node:test";
import assert from "node:assert/strict";
import { haversineKm, stepToward } from "./geo.js";

const a = { lat: 21.15, lng: 79.08 };
const b = { lat: 21.2, lng: 79.15 };

test("moves closer without arriving when the target is far", () => {
  const next = stepToward(a, b, 0.06);
  assert.equal(next.arrived, false);
  assert.ok(haversineKm(next, b) < haversineKm(a, b));
  assert.ok(Math.abs(haversineKm(a, next) - 0.06) < 0.005); // moved about one step
});

test("snaps to the target and reports arrival when within one step", () => {
  const near = { lat: a.lat + 0.0001, lng: a.lng };
  const next = stepToward(a, near, 0.06);
  assert.equal(next.arrived, true);
  assert.deepEqual({ lat: next.lat, lng: next.lng }, near);
});

test("a rider already at the target arrives immediately", () => {
  assert.equal(stepToward(a, a, 0.06).arrived, true);
});
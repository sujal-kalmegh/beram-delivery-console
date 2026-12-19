import test from "node:test";
import assert from "node:assert/strict";
import { pickNearestRider } from "./riderPicker.js";

const store = { lat: 21.15, lng: 79.08 };

test("picks the nearest rider", () => {
  const riders = [
    { id: 1, lat: 21.2, lng: 79.2, active: 0 },
    { id: 2, lat: 21.151, lng: 79.081, active: 0 },
  ];
  assert.equal(pickNearestRider(riders, store).id, 2);
});

test("skips riders who already have 2 orders", () => {
  const riders = [
    { id: 1, lat: 21.151, lng: 79.081, active: 2 }, // nearest but full
    { id: 2, lat: 21.2, lng: 79.2, active: 1 },
  ];
  assert.equal(pickNearestRider(riders, store).id, 2);
});

test("returns null when every rider is full", () => {
  const riders = [
    { id: 1, lat: 21.15, lng: 79.08, active: 2 },
    { id: 2, lat: 21.16, lng: 79.09, active: 2 },
  ];
  assert.equal(pickNearestRider(riders, store), null);
});
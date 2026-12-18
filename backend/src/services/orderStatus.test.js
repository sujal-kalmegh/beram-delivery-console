import test from "node:test";
import assert from "node:assert/strict";
import { canTransition, STATUSES } from "./orderStatus.js";

test("allows the normal happy path", () => {
  const path = ["placed", "accepted", "rider_assigned", "picked_up", "delivered"];
  for (let i = 0; i < path.length - 1; i++) assert.ok(canTransition(path[i], path[i + 1]));
});

test("rejects skipping steps", () => {
  assert.equal(canTransition("placed", "delivered"), false);
  assert.equal(canTransition("placed", "rider_assigned"), false);
  assert.equal(canTransition("accepted", "picked_up"), false);
});

test("cancel is only allowed from placed or accepted", () => {
  for (const s of STATUSES) {
    assert.equal(canTransition(s, "cancelled"), s === "placed" || s === "accepted");
  }
});

test("final states cannot move", () => {
  for (const s of STATUSES) {
    assert.equal(canTransition("delivered", s), false);
    assert.equal(canTransition("cancelled", s), false);
  }
});
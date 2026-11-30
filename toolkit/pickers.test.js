import test from "node:test";
import assert from "node:assert/strict";
import { createRoundRobin, leastConnections, twoChoices } from "./pickers.js";

const servers = [
  { name: "a", active: 3 },
  { name: "b", active: 1 },
  { name: "c", active: 2 },
];

test("round robin cycles through servers", () => {
  const pick = createRoundRobin();
  assert.deepEqual(
    Array.from({ length: 5 }, () => pick(servers).name),
    ["a", "b", "c", "a", "b"]
  );
});

test("least connections returns the least-loaded server", () => {
  assert.equal(leastConnections(servers), servers[1]);
});

test("two choices picks the less-loaded of two distinct random servers", () => {
  const values = [0, 0.5];
  assert.equal(twoChoices(servers, () => values.shift()), servers[2]);
});

test("pickers reject an empty server list", () => {
  assert.throws(() => createRoundRobin()([]), /non-empty array/);
  assert.throws(() => leastConnections([]), /non-empty array/);
  assert.throws(() => twoChoices([]), /non-empty array/);
});

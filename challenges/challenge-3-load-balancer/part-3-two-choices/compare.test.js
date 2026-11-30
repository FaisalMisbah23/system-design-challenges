import test from "node:test";
import assert from "node:assert/strict";
import { runLoad, spawnServer } from "../../../toolkit/load.js";
import { leastConnections, twoChoices } from "../../../toolkit/pickers.js";
import { startProxy } from "../proxy.js";

test("least connections picks the least busy healthy backend", () => {
  const pool = [
    { name: "A", active: 4, healthy: true },
    { name: "B", active: 1, healthy: false },
    { name: "C", active: 2, healthy: true },
  ];
  assert.equal(leastConnections(pool).name, "C");
});

test("two choices never picks the single busiest backend", () => {
  const pool = [
    { name: "A", active: 0, healthy: true },
    { name: "B", active: 9, healthy: true },
    { name: "C", active: 3, healthy: true },
  ];
  for (let i = 0; i < 200; i++) assert.notEqual(twoChoices(pool).name, "B");
});

test("least connections sends less work to a slow backend", async () => {
  const backends = [];
  for (const [name, ms] of [["A", "5"], ["B", "5"], ["C", "25"]]) {
    const server = await spawnServer(new URL("../backend.js", import.meta.url), { NAME: name, SERVICE_MS: ms });
    backends.push({ name, url: server.url, stop: server.stop });
  }
  const proxy = await startProxy({ backends, pick: leastConnections });
  try {
    await runLoad({ url: proxy.url, rate: 100, seconds: 2 });
    const total = proxy.pool.reduce((sum, b) => sum + b.served, 0);
    const shareC = proxy.pool[2].served / total;
    assert.ok(shareC < 0.25, `the slow backend got ${(shareC * 100).toFixed(0)}% of requests`);
  } finally {
    proxy.stop();
    for (const b of backends) b.stop();
  }
});
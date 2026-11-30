import test from "node:test";
import assert from "node:assert/strict";
import { setTimeout as sleep } from "node:timers/promises";
import { runLoad, spawnServer } from "../../../toolkit/load.js";
import { createRoundRobin } from "../../../toolkit/pickers.js";
import { startProxy } from "../proxy.js";
import { startHealthChecks } from "../health.js";

const backendUrl = new URL("../backend.js", import.meta.url);

async function twoBackends() {
  const out = [];
  for (const name of ["A", "B"]) {
    const server = await spawnServer(backendUrl, { NAME: name, SERVICE_MS: "1" });
    out.push({ name, url: server.url, stop: server.stop });
  }
  return out;
}

test("a dead backend is marked unhealthy, a live one stays healthy", async () => {
  const backends = await twoBackends();
  const proxy = await startProxy({ backends, pick: createRoundRobin() });
  const checks = startHealthChecks(proxy.pool, { everyMs: 100, failAfter: 2, passAfter: 2 });
  try {
    backends[1].stop();
    await sleep(600);
    assert.deepEqual(proxy.pool.map((b) => b.healthy), [true, false]);
  } finally {
    checks.stop();
    proxy.stop();
    backends[0].stop();
  }
});

test("a backend that comes back is let back in", async () => {
  const backends = await twoBackends();
  const proxy = await startProxy({ backends, pick: createRoundRobin() });
  const checks = startHealthChecks(proxy.pool, { everyMs: 100, failAfter: 2, passAfter: 2 });
  let again = null;
  try {
    backends[1].stop();
    await sleep(600);
    assert.equal(proxy.pool[1].healthy, false);
    again = await spawnServer(backendUrl, { NAME: "B", SERVICE_MS: "1", PORT: new URL(backends[1].url).port });
    await sleep(600);
    assert.equal(proxy.pool[1].healthy, true);
  } finally {
    checks.stop();
    proxy.stop();
    backends[0].stop();
    again?.stop();
  }
});

test("after the checks remove it, no request fails", async () => {
  const backends = await twoBackends();
  const proxy = await startProxy({ backends, pick: createRoundRobin() });
  const checks = startHealthChecks(proxy.pool, { everyMs: 100, failAfter: 2, passAfter: 2 });
  try {
    backends[1].stop();
    await sleep(600);
    const { results } = await runLoad({ url: proxy.url, rate: 50, seconds: 1 });
    assert.ok(results.length > 20, `only ${results.length} requests`);
    assert.equal(results.filter((r) => !r.ok).length, 0);
  } finally {
    checks.stop();
    proxy.stop();
    backends[0].stop();
  }
});

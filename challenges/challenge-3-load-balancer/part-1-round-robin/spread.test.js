import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { spawnServer } from "../../../toolkit/load.js";
import { createRoundRobin } from "../../../toolkit/pickers.js";
import { startProxy } from "../proxy.js";

// GET a URL and return the body as text.
function getText(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let body = "";
      res.on("data", (chunk) => (body += chunk));
      res.on("end", () => resolve(body.trim()));
    }).on("error", reject);
  });
}

test("round robin takes turns", () => {
  const pick = createRoundRobin();
  const servers = [{ name: "A" }, { name: "B" }, { name: "C" }];
  const names = Array.from({ length: 6 }, () => pick(servers).name);
  assert.deepEqual(names, ["A", "B", "C", "A", "B", "C"]);
});

test("the proxy spreads 30 requests 10, 10, 10", async () => {
  const backends = [];
  for (const name of ["A", "B", "C"]) {
    const server = await spawnServer(new URL("../backend.js", import.meta.url), { NAME: name, SERVICE_MS: "1" });
    backends.push({ name, url: server.url, stop: server.stop });
  }
  const proxy = await startProxy({ backends, pick: createRoundRobin() });
  try {
    const counts = { A: 0, B: 0, C: 0 };
    for (let i = 0; i < 30; i++) counts[await getText(proxy.url)]++;
    assert.deepEqual(counts, { A: 10, B: 10, C: 10 });
  } finally {
    proxy.stop();
    for (const b of backends) b.stop();
  }
});
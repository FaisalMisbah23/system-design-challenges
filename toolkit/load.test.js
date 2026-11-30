import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { runLoad } from "./load.js";

test("runLoad records request time and whether every response succeeded", async () => {
  const server = http.createServer((req, res) => {
    res.writeHead(req.url === "/failure" ? 502 : 200);
    res.end();
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const success = await runLoad({ url: `${base}/success`, rate: 100, seconds: 0.2, seed: 1 });
    const failure = await runLoad({ url: `${base}/failure`, rate: 100, seconds: 0.2, fanout: 2, seed: 1 });

    assert.ok(success.results.length > 0);
    assert.equal(success.results.length, success.latencies.length);
    assert.ok(success.results.every(({ at, ms, ok }) => Number.isFinite(at) && at >= 0 && ms >= 0 && ok));
    assert.ok(failure.results.length > 0);
    assert.ok(failure.results.every(({ ok }) => !ok));
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});

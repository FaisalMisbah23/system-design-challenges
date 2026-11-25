import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { spawnServer } from "../../../toolkit/load.js";
import { longPolling, polling, serverSentEvents, webSocket } from "./clients.js";
 
test("every way gets both messages, in order, and polling asks the most", async () => {
  // Two messages, at 200 ms and 500 ms after each reset.
  const server = await spawnServer(new URL("./chat-server.js", import.meta.url), { SCHEDULE: "200,500" });
  const base = server.url.replace(/\/$/, "");
  const control = (path) => new Promise((resolve) => {
    http.get(`${base}${path}`, { agent: false }, (res) => {
      let body = "";
      res.on("data", (c) => (body += c));
      res.on("end", () => resolve(JSON.parse(body)));
    });
  });
  try {
    const requests = {};
    for (const [name, run] of [
      ["polling", () => polling({ base, ms: 1200, everyMs: 150 })],
      ["long", () => longPolling({ base, ms: 1200 })],
      ["sse", () => serverSentEvents({ base, ms: 1200 })],
      ["ws", () => webSocket({ base, ms: 1200 })],
    ]) {
      await control("/reset");
      const got = await run();
      assert.deepEqual(got.map((m) => m.id), [1, 2], `${name} got ${JSON.stringify(got)}`);
      requests[name] = (await control("/stats")).requests;
    }
    assert.equal(requests.sse, 1);
    assert.equal(requests.ws, 1);
    assert.ok(requests.long >= 3 && requests.long <= 4, `long polling made ${requests.long} requests`);
    assert.ok(requests.polling > requests.long, `polling ${requests.polling}, long polling ${requests.long}`);
  } finally {
    server.stop();
  }
});
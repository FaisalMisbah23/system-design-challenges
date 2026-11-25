import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { timeRequests } from "../../../toolkit/net.js";
 
// A local server that counts the TCP connections it accepts.
async function countingServer() {
  let connections = 0;
  const server = http.createServer((req, res) => res.end("ok"));
  server.on("connection", () => connections++);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  return { url: `http://127.0.0.1:${server.address().port}/`, count: () => connections, close: () => server.close() };
}
 
test("without reuse, every request opens a new connection", async () => {
  const s = await countingServer();
  try {
    const r = await timeRequests({ url: s.url, count: 5, reuse: false });
    assert.equal(r.times.length, 5);
    assert.equal(r.newConnections, 5);
    assert.equal(s.count(), 5);
  } finally {
    s.close();
  }
});
 
test("with reuse, five requests share one connection", async () => {
  const s = await countingServer();
  try {
    const r = await timeRequests({ url: s.url, count: 5, reuse: true });
    assert.equal(r.newConnections, 1);
    assert.equal(s.count(), 1);
  } finally {
    s.close();
  }
});
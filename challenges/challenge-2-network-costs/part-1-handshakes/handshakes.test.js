import test from "node:test";
import assert from "node:assert/strict";
import net from "node:net";
import { median, timeConnection } from "../../../toolkit/net.js";
 
test("median is the middle value", () => {
  assert.equal(median([30, 10, 20]), 20);
  assert.equal(median([40, 10, 30, 20]), 25);
});
 
test("times every step of a plain connection, in order", async () => {
  // A tiny local server that answers any request after 30 ms.
  const server = net.createServer((socket) => {
    socket.once("data", () => setTimeout(() => socket.end("HTTP/1.1 200 OK\r\nContent-Length: 0\r\n\r\n"), 30));
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    const t = await timeConnection({ host: "127.0.0.1", port: server.address().port, secure: false });
    assert.ok(t.dns >= 0, "dns must not be negative");
    assert.equal(t.tls, 0, "no TLS on a plain connection");
    assert.ok(t.tcp >= 0 && t.tcp < 30, `local TCP took ${t.tcp.toFixed(1)} ms`);
    assert.ok(t.firstByte >= 29, `first byte after ${t.firstByte.toFixed(1)} ms, before the server answered`);
  } finally {
    server.close();
  }
});
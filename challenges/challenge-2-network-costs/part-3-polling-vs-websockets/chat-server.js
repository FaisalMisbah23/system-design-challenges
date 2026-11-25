// A tiny chat server that offers the same messages four ways: polling,
// long polling, server-sent events and a WebSocket. It counts every request,
// every WebSocket message and every byte on the wire, so the four can be compared.
import http from "node:http";
import { createHash } from "node:crypto";
 
// When each message is "written", in ms after /reset. Override with SCHEDULE="200,500".
const SCHEDULE = (process.env.SCHEDULE ?? "1200,1900,5600,8300,10400").split(",").map(Number);
const HOLD_MS = Number(process.env.HOLD_MS ?? 20000); // longest time a long poll is held
 
let messages = []; // { id, text, sentAt }
let timers = [];
let listeners = new Set(); // called with each new message
let stats = { requests: 0, pushes: 0 };
const sockets = new Map(); // socket -> bytes already counted before the last reset
 
function publish(text) {
  const msg = { id: messages.length + 1, text, sentAt: Date.now() };
  messages.push(msg);
  for (const listener of listeners) listener(msg);
}
 
function reset() {
  for (const t of timers) clearTimeout(t);
  messages = [];
  listeners = new Set();
  stats = { requests: 0, pushes: 0 };
  for (const socket of sockets.keys()) sockets.set(socket, socket.bytesRead + socket.bytesWritten);
  timers = SCHEDULE.map((ms, i) => setTimeout(() => publish(`message ${i + 1}`), ms));
}
 
const newer = (after) => messages.filter((m) => m.id > after);
const json = (res, body) => {
  res.writeHead(200, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
};
 
const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  const after = Number(url.searchParams.get("after") ?? 0);
  if (url.pathname === "/reset" || url.pathname === "/stats") {
    sockets.delete(req.socket); // control requests are not part of the comparison
    if (url.pathname === "/reset") reset();
    let bytes = 0;
    for (const [socket, before] of sockets) bytes += socket.bytesRead + socket.bytesWritten - before;
    return json(res, { ...stats, bytes });
  }
  stats.requests++;
  if (url.pathname === "/poll") return json(res, newer(after)); // answer at once, even if empty
  if (url.pathname === "/long") {
    if (newer(after).length) return json(res, newer(after));
    const onMessage = () => { finish(); json(res, newer(after)); };
    const timer = setTimeout(() => { finish(); json(res, []); }, HOLD_MS); // hold, then give up
    const finish = () => { clearTimeout(timer); listeners.delete(onMessage); };
    listeners.add(onMessage);
    req.on("close", finish);
    return;
  }
  if (url.pathname === "/events") {
    res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache" });
    const send = (m) => { res.write(`id: ${m.id}\ndata: ${JSON.stringify(m)}\n\n`); stats.pushes++; };
    newer(Number(req.headers["last-event-id"] ?? 0)).forEach(send); // resume after a reconnect
    listeners.add(send);
    req.on("close", () => listeners.delete(send));
    return;
  }
  res.writeHead(404).end();
});
 
server.on("connection", (socket) => sockets.set(socket, 0));
 
// WebSocket: answer the upgrade request, then push each message as one
// small text frame (RFC 6455). Messages from the client are not needed here.
server.on("upgrade", (req, socket) => {
  stats.requests++;
  const accept = createHash("sha1").update(req.headers["sec-websocket-key"] + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").digest("base64");
  socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
  const send = (m) => {
    const payload = Buffer.from(JSON.stringify(m));
    socket.write(Buffer.concat([Buffer.from([0x81, payload.length]), payload])); // final text frame, under 126 bytes
    stats.pushes++;
  };
  listeners.add(send);
  socket.on("close", () => listeners.delete(send));
  socket.on("error", () => listeners.delete(send));
});
 
server.listen(0, "127.0.0.1", () => {
  const { port } = server.address();
  if (process.send) process.send({ port }); // started by toolkit/load.js
  else console.log(`chat server on http://127.0.0.1:${port}/`);
});
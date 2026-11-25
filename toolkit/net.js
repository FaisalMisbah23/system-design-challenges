// toolkit/net.js: time the steps of a connection, and send requests one
// after another with or without reusing the connection. No packages needed.
import net from "node:net";
import tls from "node:tls";
import http from "node:http";
import https from "node:https";
import { lookup } from "node:dns/promises";
 
// Open one connection and time each step: DNS lookup, TCP handshake, TLS
// handshake, then one small request until its first byte comes back.
// All times are in milliseconds.
export async function timeConnection({ host, port = 443, secure = true, tlsVersion = "TLSv1.3" }) {
  const start = performance.now();
  let address = host;
  if (!net.isIP(host)) {
    // Ask the operating system, which asks its DNS resolver or answers from its cache.
    ({ address } = await lookup(host, { family: 4 }));
  }
  const looked = performance.now();
  return new Promise((resolve, reject) => {
    const socket = secure
      ? tls.connect({ host: address, port, servername: host, minVersion: tlsVersion, maxVersion: tlsVersion })
      : net.connect({ host: address, port });
    const times = { dns: looked - start, tcp: 0, tls: 0, firstByte: 0 };
    let connected = 0;
    let asked = 0;
    const ask = () => {
      asked = performance.now();
      socket.write(`HEAD / HTTP/1.1\r\nHost: ${host}\r\nConnection: close\r\n\r\n`);
    };
    socket.once("connect", () => {
      connected = performance.now();
      times.tcp = connected - looked; // SYN out, SYN-ACK back: one round trip
      if (!secure) ask();
    });
    socket.once("secureConnect", () => {
      times.tls = performance.now() - connected; // hello out, keys back
      times.protocol = socket.getProtocol();
      ask();
    });
    socket.once("data", () => {
      times.firstByte = performance.now() - asked; // request out, answer back
      socket.destroy();
      resolve(times);
    });
    socket.once("error", reject);
    socket.setTimeout(10_000, () => socket.destroy(new Error(`no answer from ${host} within 10 s`)));
  });
}
 
// Send `count` GET requests one after another and time each one. With
// reuse = false every request opens a new connection; with reuse = true
// they share one kept-alive connection. Returns each request's time and
// how many new connections were opened.
export async function timeRequests({ url, count, reuse }) {
  const lib = url.startsWith("https:") ? https : http;
  const agent = new lib.Agent({ keepAlive: reuse, maxSockets: 1 });
  const times = [];
  let newConnections = 0;
  for (let i = 0; i < count; i++) {
    const start = performance.now();
    await new Promise((resolve, reject) => {
      const req = lib.get(url, { agent }, (res) => {
        res.resume(); // read and drop the body
        res.on("end", resolve);
      });
      req.on("socket", () => {
        if (!req.reusedSocket) newConnections++;
      });
      req.on("error", reject);
    });
    times.push(performance.now() - start);
  }
  agent.destroy();
  return { times, newConnections };
}
 
// The middle value: half the runs were faster, half slower.
export function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}
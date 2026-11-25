// Part 3: the same five chat messages, delivered four ways. Count requests,
// pushed messages and bytes, and measure how late each message was seen.
import http from "node:http";
import { writeFileSync } from "node:fs";
import { spawnServer } from "../../../toolkit/load.js";
import { barChart } from "../../../toolkit/chart.js";
import { longPolling, polling, serverSentEvents, webSocket } from "./clients.js";
 
const SECONDS = 12; // how long each way runs; the server writes 5 messages in that time
const POLL_MS = 1000; // polling interval
 
const server = await spawnServer(new URL("./chat-server.js", import.meta.url));
const base = server.url.replace(/\/$/, "");
// Control calls use their own short connection, so they are not counted.
const control = (path) => new Promise((resolve, reject) => {
  http.get(`${base}${path}`, { agent: false }, (res) => {
    let body = "";
    res.on("data", (c) => (body += c));
    res.on("end", () => resolve(JSON.parse(body)));
  }).on("error", reject);
});
 
const ways = [
  ["polling 1 s", () => polling({ base, ms: SECONDS * 1000, everyMs: POLL_MS })],
  ["long polling", () => longPolling({ base, ms: SECONDS * 1000 })],
  ["SSE", () => serverSentEvents({ base, ms: SECONDS * 1000 })],
  ["WebSocket", () => webSocket({ base, ms: SECONDS * 1000 })],
];
 
console.log(`5 messages in ${SECONDS} s, one client\n`);
console.log("way            got  requests  pushes  bytes  mean delay ms  max delay ms");
const groups = [];
for (const [name, run] of ways) {
  await control("/reset");
  const got = await run();
  const s = await control("/stats");
  const delays = got.map((m) => m.delay);
  const mean = delays.reduce((a, b) => a + b, 0) / delays.length;
  groups.push({ label: name, requests: s.requests });
  console.log(
    `${name.padEnd(13)}  ${String(got.length).padStart(3)}  ${String(s.requests).padStart(8)}  ${String(s.pushes).padStart(6)}  ` +
    `${String(s.bytes).padStart(5)}  ${mean.toFixed(0).padStart(13)}  ${Math.max(...delays).toFixed(0).padStart(12)}`
  );
}
server.stop();
 
writeFileSync(new URL("./chart.svg", import.meta.url), barChart({
  title: `HTTP requests to deliver 5 messages in ${SECONDS} s`,
  yLabel: "requests",
  groups,
  series: [{ key: "requests", name: "requests", color: "#2563eb" }],
}));
console.log("\nwrote chart.svg");
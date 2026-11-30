// Part 3: one backend is three times slower than the others. Send the same
// traffic with round robin, least connections and two random choices.
import { writeFileSync } from "node:fs";
import { runLoad, spawnServer } from "../../../toolkit/load.js";
import { summarize } from "../../../toolkit/stats.js";
import { lineChart } from "../../../toolkit/chart.js";
import { createRoundRobin, leastConnections, twoChoices } from "../../../toolkit/pickers.js";
import { startProxy } from "../proxy.js";

const SECONDS = Number(process.env.STEP_SECONDS ?? 6);
const RATES = [60, 90, 120, 150]; // requests per second
const SPEEDS = { A: 10, B: 10, C: 30 }; // average ms of work: C can finish only about 33 a second
const PICKERS = {
  "round robin": () => createRoundRobin(),
  "least connections": () => leastConnections,
  "two choices": () => (pool) => twoChoices(pool),
};
const backendUrl = new URL("../backend.js", import.meta.url);

const backends = [];
for (const [name, ms] of Object.entries(SPEEDS)) {
  const server = await spawnServer(backendUrl, { NAME: name, SERVICE_MS: String(ms) });
  backends.push({ name, url: server.url, stop: server.stop });
}

console.log("picker             rate/s  p50 ms  p99 ms  share sent to slow C");
const points = new Map(RATES.map((rate) => [rate, { x: rate }]));
for (const [label, makePick] of Object.entries(PICKERS)) {
  const proxy = await startProxy({ backends, pick: makePick() });
  for (const rate of RATES) {
    for (const b of proxy.pool) b.served = 0;
    const { latencies } = await runLoad({ url: proxy.url, rate, seconds: SECONDS });
    const s = summarize(latencies);
    const total = proxy.pool.reduce((sum, b) => sum + b.served, 0);
    const shareC = proxy.pool[2].served / total;
    points.get(rate)[label] = s.p99;
    console.log(`${label.padEnd(17)}  ${String(rate).padStart(6)}  ${s.p50.toFixed(1).padStart(6)}  ${s.p99.toFixed(1).padStart(6)}  ${(shareC * 100).toFixed(0).padStart(5)}%`);
  }
  proxy.stop();
}
for (const b of backends) b.stop();

writeFileSync(new URL("./chart.svg", import.meta.url), lineChart({
  title: "p99 with one slow backend, by picker",
  xLabel: "requests per second",
  yLabel: "p99 in milliseconds",
  points: [...points.values()],
  series: [
    { key: "round robin", color: "#dc2626" },
    { key: "least connections", color: "#2563eb" },
    { key: "two choices", color: "#16a34a" },
  ],
}));
console.log("\nwrote chart.svg");
// Part 1: the same traffic through the proxy to one backend, then to three.
import { writeFileSync } from "node:fs";
import { runLoad, spawnServer } from "../../../toolkit/load.js";
import { summarize } from "../../../toolkit/stats.js";
import { lineChart } from "../../../toolkit/chart.js";
import { createRoundRobin } from "../../../toolkit/pickers.js";
import { startProxy } from "../proxy.js";

const SECONDS = Number(process.env.STEP_SECONDS ?? 8); // how long each step runs
const RATES = [30, 60, 90, 120, 150]; // requests per second
const backendUrl = new URL("../backend.js", import.meta.url);

const backends = [];
for (const name of ["A", "B", "C"]) {
  const server = await spawnServer(backendUrl, { NAME: name, SERVICE_MS: "10" });
  backends.push({ name, url: server.url, stop: server.stop });
}

console.log("backends  rate/s  p50 ms  p99 ms  served per backend");
const points = new Map(RATES.map((rate) => [rate, { x: rate }]));
for (const count of [1, 3]) {
  const proxy = await startProxy({ backends: backends.slice(0, count), pick: createRoundRobin() });
  for (const rate of RATES) {
    for (const b of proxy.pool) b.served = 0;
    const { latencies } = await runLoad({ url: proxy.url, rate, seconds: SECONDS });
    const s = summarize(latencies);
    points.get(rate)[`${count} backend${count > 1 ? "s" : ""}`] = s.p99;
    const served = proxy.pool.map((b) => `${b.name} ${b.served}`).join(", ");
    console.log(`${String(count).padStart(8)}  ${String(rate).padStart(6)}  ${s.p50.toFixed(1).padStart(6)}  ${s.p99.toFixed(1).padStart(6)}  ${served}`);
  }
  proxy.stop();
}
for (const b of backends) b.stop();

writeFileSync(new URL("./chart.svg", import.meta.url), lineChart({
  title: "p99 through the proxy: one backend or three",
  xLabel: "requests per second",
  yLabel: "p99 in milliseconds",
  points: [...points.values()],
  series: [{ key: "1 backend", color: "#dc2626" }, { key: "3 backends", color: "#2563eb" }],
}));
console.log("\nwrote chart.svg");
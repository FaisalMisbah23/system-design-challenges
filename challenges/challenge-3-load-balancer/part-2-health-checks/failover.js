// Part 2: kill backend B in the middle of a run, with and without health
// checks, then start it again. Count errors and p99 second by second.
import { writeFileSync } from "node:fs";
import { runLoad, spawnServer } from "../../../toolkit/load.js";
import { percentile } from "../../../toolkit/stats.js";
import { lineChart } from "../../../toolkit/chart.js";
import { createRoundRobin } from "../../../toolkit/pickers.js";
import { startProxy } from "../proxy.js";
import { startHealthChecks } from "../health.js";

const RATE = 150; // requests per second, about 50% of three backends
const SECONDS = 12;
const KILL_AT = 4;
const RESTART_AT = 8;
const CHECKS = { everyMs: 500, failAfter: 2, passAfter: 2 };
const backendUrl = new URL("../backend.js", import.meta.url);

async function run(withChecks) {
  const backends = [];
  for (const name of ["A", "B", "C"]) {
    const server = await spawnServer(backendUrl, { NAME: name, SERVICE_MS: "10" });
    backends.push({ name, url: server.url, stop: server.stop });
  }

  const proxy = await startProxy({ backends, pick: createRoundRobin() });
  const t0 = performance.now();
  const at = () => ((performance.now() - t0) / 1000).toFixed(1);
  const checks = withChecks
    ? startHealthChecks(proxy.pool, {
        ...CHECKS,
        onChange: (backend) => console.log(`  ${at()} s: ${backend.name} marked ${backend.healthy ? "healthy" : "unhealthy"}`),
      })
    : null;
  const backendB = backends[1];
  let restartTask = Promise.resolve();
  let restartError;

  const killTimer = setTimeout(() => {
    backendB.stop();
    console.log(`  ${at()} s: B killed`);
  }, KILL_AT * 1000);
  const restartTimer = setTimeout(() => {
    restartTask = spawnServer(backendUrl, {
      NAME: "B",
      SERVICE_MS: "10",
      PORT: new URL(backendB.url).port,
    }).then((server) => {
      backendB.stop = server.stop;
      console.log(`  ${at()} s: B started again`);
    }, (error) => {
      restartError = error;
    });
  }, RESTART_AT * 1000);

  try {
    const { results } = await runLoad({ url: proxy.url, rate: RATE, seconds: SECONDS });
    await restartTask;
    if (restartError) throw restartError;

    return Array.from({ length: SECONDS }, (_, second) => {
      const inSecond = results.filter((result) => result.at >= second && result.at < second + 1);
      const successful = inSecond.filter((result) => result.ok).map((result) => result.ms);
      return {
        second,
        sent: inSecond.length,
        errors: inSecond.length - successful.length,
        p99: percentile(successful, 99),
      };
    });
  } finally {
    clearTimeout(killTimer);
    clearTimeout(restartTimer);
    checks?.stop();
    proxy.stop();
    for (const backend of backends) backend.stop();
    await restartTask;
  }
}

console.log("Run 1: no health checks");
const withoutChecks = await run(false);
console.log("Run 2: health checks every 500 ms, out after 2 failures, back after 2 passes");
const withChecks = await run(true);

console.log("\nsecond  sent  errors (no checks)  errors (checks)  p99 ms (checks)");
for (let second = 0; second < SECONDS; second++) {
  console.log(
    `${String(second).padStart(6)}  ${String(withChecks[second].sent).padStart(4)}  ` +
    `${String(withoutChecks[second].errors).padStart(18)}  ${String(withChecks[second].errors).padStart(15)}  ` +
    `${withChecks[second].p99.toFixed(1).padStart(15)}`
  );
}

const totalErrors = (rows) => rows.reduce((sum, row) => sum + row.errors, 0);
console.log(`\nerrors in total: ${totalErrors(withoutChecks)} without checks, ${totalErrors(withChecks)} with checks`);

writeFileSync(new URL("./chart.svg", import.meta.url), lineChart({
  title: `Errors per second when B dies at ${KILL_AT} s and returns at ${RESTART_AT} s`,
  xLabel: "second of the run",
  yLabel: "failed requests",
  points: withChecks.map((row, second) => ({
    x: second,
    "no checks": withoutChecks[second].errors,
    checks: row.errors,
  })),
  series: [{ key: "no checks", color: "#dc2626" }, { key: "checks", color: "#2563eb" }],
}));
console.log("wrote chart.svg");

// Part 2: send 10 requests one after another, first opening a new connection
// for each, then reusing one kept-alive connection. Compare the times.
import { writeFileSync } from "node:fs";
import { timeRequests } from "../../../toolkit/net.js";
import { lineChart } from "../../../toolkit/chart.js";
 
const URL_TO_GET = process.argv[2] ?? "https://example.com/";
const COUNT = 10;
 
const fresh = await timeRequests({ url: URL_TO_GET, count: COUNT, reuse: false });
const reused = await timeRequests({ url: URL_TO_GET, count: COUNT, reuse: true });
 
console.log(`${COUNT} requests to ${URL_TO_GET}, one after another\n`);
console.log("request  new connection ms  reused connection ms");
const points = [];
let sumFresh = 0;
let sumReused = 0;
for (let i = 0; i < COUNT; i++) {
  sumFresh += fresh.times[i];
  sumReused += reused.times[i];
  points.push({ x: i + 1, new: sumFresh, reused: sumReused });
  console.log(`${String(i + 1).padStart(7)}  ${fresh.times[i].toFixed(0).padStart(17)}  ${reused.times[i].toFixed(0).padStart(20)}`);
}
console.log(`  total  ${sumFresh.toFixed(0).padStart(17)}  ${sumReused.toFixed(0).padStart(20)}`);
console.log(`\nconnections opened: ${fresh.newConnections} without reuse, ${reused.newConnections} with reuse`);
 
writeFileSync(new URL("./chart.svg", import.meta.url), lineChart({
  title: "Total time for N requests in a row",
  xLabel: "requests sent",
  yLabel: "milliseconds, added up",
  points,
  series: [{ key: "new", color: "#dc2626" }, { key: "reused", color: "#2563eb" }],
}));
console.log("wrote chart.svg");
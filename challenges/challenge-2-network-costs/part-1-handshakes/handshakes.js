// Part 1: time DNS, TCP, TLS and the first byte for TLS 1.3 and TLS 1.2,
// and count how many round trips each step took.
import { writeFileSync } from "node:fs";
import { median, timeConnection } from "../../../toolkit/net.js";
import { barChart } from "../../../toolkit/chart.js";
 
const HOST = process.argv[2] ?? "example.com"; // any HTTPS site that allows HEAD requests
const RUNS = 5; // connections per TLS version; we report the median
 
const results = {};
for (const version of ["TLSv1.3", "TLSv1.2"]) {
  const runs = [];
  for (let i = 0; i < RUNS; i++) runs.push(await timeConnection({ host: HOST, tlsVersion: version }));
  results[version] = Object.fromEntries(["dns", "tcp", "tls", "firstByte"].map((k) => [k, median(runs.map((r) => r[k]))]));
}
 
// The TCP handshake is exactly one round trip, so it measures the distance.
const rtt = results["TLSv1.3"].tcp;
console.log(`host ${HOST}, median of ${RUNS} connections each, one round trip is about ${rtt.toFixed(0)} ms\n`);
console.log("step        TLS 1.3 ms  round trips   TLS 1.2 ms  round trips");
const steps = [["DNS", "dns"], ["TCP", "tcp"], ["TLS", "tls"], ["first byte", "firstByte"]];
for (const [name, key] of steps) {
  const a = results["TLSv1.3"][key];
  const b = results["TLSv1.2"][key];
  console.log(
    `${name.padEnd(10)}  ${a.toFixed(0).padStart(10)}  ${(a / rtt).toFixed(1).padStart(11)}   ` +
    `${b.toFixed(0).padStart(10)}  ${(b / rtt).toFixed(1).padStart(11)}`
  );
}
const total = (r) => r.dns + r.tcp + r.tls + r.firstByte;
console.log(`${"total".padEnd(10)}  ${total(results["TLSv1.3"]).toFixed(0).padStart(10)}  ${"".padStart(11)}   ${total(results["TLSv1.2"]).toFixed(0).padStart(10)}`);
 
writeFileSync(new URL("./chart.svg", import.meta.url), barChart({
  title: `Time for each step of one HTTPS request to ${HOST}`,
  yLabel: "milliseconds (median)",
  groups: steps.map(([label, key]) => ({ label, tls13: results["TLSv1.3"][key], tls12: results["TLSv1.2"][key] })),
  series: [{ key: "tls13", name: "TLS 1.3", color: "#2563eb" }, { key: "tls12", name: "TLS 1.2", color: "#9ca3af" }],
}));
console.log("\nwrote chart.svg");
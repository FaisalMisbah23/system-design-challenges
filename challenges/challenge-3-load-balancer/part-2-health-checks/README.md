# Part 2: Health checks and failover

## 1. The idea in plain words

A load balancer can periodically ask each backend if it is ready to serve requests. A backend that fails enough checks in a row is removed from rotation; after it passes enough checks in a row, it can receive traffic again. This helps the proxy avoid repeatedly sending requests to a backend that is down.

## 2. An everyday comparison

Imagine a building with a fire alarm that must go off twice before the manager clears the building. A single alarm may be a false signal, so the manager waits for a second consecutive alarm; after the all-clear signal is heard twice, the building can be used again. The failure and recovery thresholds work the same way: one bad check does not change the backend's status.

## 3. The steps in the code

| Step | What happens | Where |
|---|---|---|
| Remember a streak for each backend | A map keyed by backend tracks consecutive passes or failures. | [`streaks`](../health.js#L18) |
| Check all backends together | Each interval starts health requests to every backend; a slow or non-200 response is a failure, and overlapping rounds are skipped. | [`check`](../health.js#L3-L11), [`Promise.all` and interval](../health.js#L21-L50) |
| Change health after a threshold | The backend is marked unhealthy after enough failures or healthy after enough passes; `onChange` runs only when its flag changes. | [threshold and status updates](../health.js#L32-L42) |
| Route around unhealthy backends | The proxy gives the picker only healthy backends, or returns 503 if none are healthy. | [`healthyPool`](../proxy.js#L13-L18) |
| Kill and restore B under load | Run a 150 requests/second load, kill B at 4 seconds, restart it at 8, and compare with health checks disabled. | [`failover.js`](./failover.js#L11-L16), [failure and restart timers](./failover.js#L38-L51) |
| Count errors and chart p99 | Group request results by send-time second; count non-200 results and calculate p99 from successful requests. | [grouping and metrics](./failover.js#L56-L70), [chart](./failover.js#L94-L108) |

## 4. Where every number comes from

- The run sends traffic at 150 requests per second for 12 seconds, kills B at second 4, and schedules its restart at second 8 ([experiment settings](./failover.js#L11-L14)).
- Health checks run every 500 ms; two consecutive failures mark a backend unhealthy and two consecutive passes restore it ([check settings](./failover.js#L15)). Their nominal failure threshold is `500 ms x 2 = 1 second`; each check also has a 1000 ms timeout by default ([health-check defaults](../health.js#L15-L16)).
- “Sent” counts requests grouped by the second they began. Errors count requests whose response was not HTTP 200; p99 is calculated only from successful request latencies, so `n/a` means there were no successful samples in that second ([result grouping](./failover.js#L56-L70), [status recorded by the load generator](../../../toolkit/load.js#L67-L72)).
- The chart compares errors per second with and without checks ([chart generation](./failover.js#L97-L108)).

## 5. My results

| Second | Sent | Errors without checks | Errors with checks | p99 ms with checks |
|---:|---:|---:|---:|---:|
| 0 | 127 | 0 | 0 | 583.8 |
| 1 | 137 | 0 | 0 | 773.0 |
| 2 | 141 | 0 | 0 | 1525.0 |
| 3 | 150 | 0 | 34 | 2174.0 |
| 4 | 149 | 49 | 50 | 2350.5 |
| 5 | 141 | 50 | 47 | 2094.1 |
| 6 | 145 | 46 | 4 | 4122.9 |
| 7 | 173 | 59 | 70 | 3928.2 |
| 8 | 165 | 41 | 165 | n/a |
| 9 | 157 | 0 | 157 | n/a |
| 10 | 172 | 0 | 172 | n/a |
| 11 | 143 | 0 | 65 | 1183.3 |

There were **245 errors without health checks** and **764 with checks** in this run. B was marked unhealthy **2.0 seconds** after it was killed, twice the nominal one-second threshold. While A and C were available after B was removed, p99 reached 4122.9 ms in second 6 and 3928.2 ms in second 7; subsequent health-check failures also marked A and C unhealthy, so no successful p99 samples were available for seconds 8–10.

![Errors per second](chart.svg)

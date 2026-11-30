# Part 2: health checks and failover

| second | sent | errors without checks | errors with checks | p99 ms with checks |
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

Total errors: **245 without checks**, **764 with checks**.

B was killed at 4.0 seconds and marked unhealthy at 6.0 seconds, a detection time of **2.0 seconds**.

That is twice the nominal `everyMs x failAfter` time of `500 ms x 2 = 1 second`, one second longer than that estimate. While A and C were still carrying requests after B was removed, p99 reached **4122.9 ms** in second 6 and **3928.2 ms** in second 7; checks also marked A and C unhealthy, leaving no successful samples in seconds 8–10.

![Errors per second](chart.svg)

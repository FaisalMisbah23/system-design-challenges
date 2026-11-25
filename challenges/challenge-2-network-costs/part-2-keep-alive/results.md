# Part 2: keep-alive

| request | new connection ms | reused connection ms |
|---:|---:|---:|
| 1 | 480 | 87 |
| 2 | 76 | 27 |
| 3 | 471 | 27 |
| 4 | 82 | 26 |
| 5 | 350 | 26 |
| 6 | 419 | 26 |
| 7 | 347 | 25 |
| 8 | 334 | 25 |
| 9 | 396 | 26 |
| 10 | 399 | 26 |
| **total** | **3356** | **321** |

Connections opened: 10 without reuse, 1 with reuse.

Using my Part 1 ruler of about 128 ms per round trip, a new-connection request averaged about 336 ms, or 2.6 round trips (the first took 480 ms, or 3.8 round trips). A service that calls another service on every request can repeatedly pay this connection setup cost, while keep-alive reuses a connection and avoids most of that overhead.

![Total time for N requests](chart.svg)

# Part 1: Round robin over one and three backends

## 1. The idea in plain words

A load balancer is a front door that receives requests and forwards each one to a backend server that can do the work. Round robin chooses the next backend in order, then starts again at the first; it is simple and spreads incoming requests predictably.

## 2. An everyday comparison

A supermarket manager sends each new shopper to the next checkout in turn: first checkout A, then B, then C, then back to A. This distributes the line without asking which cashier is currently busiest.

## 3. The steps in the code

| Step | What happens | Where |
|---|---|---|
| Set up backends | Start three backend processes, each configured for 10 ms average work. | [`spread.js`](./spread.js#L13-L16), [`backend.js`](../backend.js#L7) |
| Pick the next backend | The proxy calls the picker with healthy backends; round robin advances through that list in order. | [`pick(healthyPool)`](../proxy.js#L14), [`createRoundRobin`](../../../toolkit/pickers.js#L7-L14) |
| Count work in flight | Increment the selected backend's active-request count. | [`backend.active++`](../proxy.js#L19) |
| Forward the request and response | Send the request upstream, then pipe the backend's answer to the customer. | [`http.request`](../proxy.js#L24-L25), [`answer.pipe(res)`](../proxy.js#L27) |
| Measure the result | Generate requests at each rate, calculate p50 and p99, and count completed requests per backend. | [`runLoad` and summary](./spread.js#L23-L29), [`served` counter](../proxy.js#L28) |
| Draw the chart | Plot p99 for the one-backend and three-backend runs at each rate. | [`chart.svg` generation](./spread.js#L35-L41) |

## 4. Where every number comes from

- The machine and Node.js version were recorded where this run was performed. The backends ran locally, and each simulated an average 10 ms of exponentially distributed work ([backend configuration](./spread.js#L13-L16), [work simulation](../backend.js#L7-L21)).
- Each rate was tested for eight seconds; the rate levels are 30, 60, 90, 120, and 150 requests per second ([duration and rates](./spread.js#L9-L10)).
- p50 and p99 are calculated from the request latencies recorded by the load generator ([measurement and summary](./spread.js#L25-L26)); percentile uses the nearest-rank method ([`percentile`](../../../toolkit/stats.js#L3-L13)).
- “Served per backend” counts completed backend responses ([increment](../proxy.js#L28)) and is printed for each run ([output](./spread.js#L28-L29)). The one-backend run goes to A; the three-backend run cycles through A, B, and C.
- The chart plots the measured p99 values at each rate ([p99 collection and chart](./spread.js#L27-L41)).

## 5. My results

| Backends | Rate/s | p50 ms | p99 ms | Served per backend |
|---:|---:|---:|---:|---|
| 1 | 30 | 10.1 | 68.4 | A 213 |
| 1 | 60 | 15.9 | 77.0 | A 449 |
| 1 | 90 | 165.4 | 354.7 | A 680 |
| 1 | 120 | 537.8 | 2480.6 | A 920 |
| 1 | 150 | 1953.9 | 5687.3 | A 1161 |
| 3 | 30 | 10.9 | 75.0 | A 71, B 71, C 71 |
| 3 | 60 | 8.6 | 53.3 | A 150, B 150, C 149 |
| 3 | 90 | 13.2 | 91.2 | A 227, B 226, C 227 |
| 3 | 120 | 13.0 | 72.7 | A 306, B 307, C 307 |
| 3 | 150 | 19.9 | 185.3 | A 390, B 390, C 389 |

With one backend, p99 rose sharply at 90 requests per second: 77.0 ms at 60 became 354.7 ms at 90, then reached 5687.3 ms at 150. Three backends kept p99 below 200 ms at every tested rate, and their request counts stayed within one request of each other at every rate.

![p99 with one and three backends](chart.svg)

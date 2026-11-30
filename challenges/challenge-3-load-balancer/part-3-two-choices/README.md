# Part 3: Two choices

## 1. The idea in plain words

When servers differ in speed, sending the same fraction of requests to each can overload the slower ones. Least connections routes to the healthy backend with the fewest active requests; the power-of-two-choices approach samples two healthy backends at random and sends the request to whichever has fewer active requests.

## 2. An everyday comparison

Imagine choosing a checkout line: round robin sends you to the next line in order, while least connections sends you to the shortest line in the whole store. Two choices asks two randomly selected cashiers how many shoppers they have, then joins the shorter of those two lines. It gets a useful view of load without checking every checkout.

## 3. The steps in the code

| Step | What happens | Where |
|---|---|---|
| Set backend speeds and test rates | A and B average 10 ms of work, C averages 30 ms; four request rates are tested. | [`SPEEDS` and `RATES`](./compare.js#L11-L12) |
| Set up the three pickers | The experiment runs round robin, least connections, and two choices against the same backends. | [`PICKERS`](./compare.js#L13-L17) |
| Pick a backend | Round robin advances through the pool; least connections takes the smallest active count; two choices selects the less active of two sampled healthy servers. | [`createRoundRobin`](../../../toolkit/pickers.js#L16-L24), [`leastConnections`](../../../toolkit/pickers.js#L26-L29), [`twoChoices`](../../../toolkit/pickers.js#L32-L52) |
| Track active requests | The proxy increments the chosen backend's active count and decrements it when the response finishes. | [`backend.active`](../proxy.js#L20-L23), [`finish`](../proxy.js#L29) |
| Forward and measure | The proxy pipes the backend response back; each run records p50, p99, and the share completed by C. | [`answer.pipe(res)`](../proxy.js#L28), [`runLoad` and measurements](./compare.js#L28-L37) |
| Draw the comparison | The chart plots p99 at every rate for each picker. | [`chart.svg` generation](./compare.js#L43-L55) |

## 4. Where every number comes from

- The backend work averages and request rates are set in [`compare.js`](./compare.js#L10-L12): A and B use 10 ms, C uses 30 ms, and the rates are 60, 90, 120, and 150 requests per second.
- Each rate runs for six seconds by default ([`SECONDS`](./compare.js#L10)). The latency percentiles summarize the requests recorded by `runLoad` ([measurement loop](./compare.js#L28-L33)).
- The share sent to C is C's completed requests divided by all completed backend requests, rounded to the nearest percent ([share calculation and output](./compare.js#L34-L37)).
- The chart uses each run's p99 values ([p99 collection and chart](./compare.js#L36-L55)).

## 5. My results

| Picker | Rate/s | p50 ms | p99 ms | Share sent to slow C |
|---|---:|---:|---:|---:|
| Round robin | 60 | 22.2 | 317.4 | 33% |
| Round robin | 90 | 28.2 | 459.4 | 33% |
| Round robin | 120 | 28.2 | 3221.4 | 33% |
| Round robin | 150 | 35.9 | 3296.9 | 33% |
| Least connections | 60 | 14.9 | 116.6 | 9% |
| Least connections | 90 | 16.3 | 148.2 | 14% |
| Least connections | 120 | 33.0 | 310.4 | 14% |
| Least connections | 150 | 51.6 | 356.6 | 17% |
| Two choices | 60 | 18.0 | 120.9 | 27% |
| Two choices | 90 | 20.6 | 186.0 | 25% |
| Two choices | 120 | 19.8 | 161.6 | 21% |
| Two choices | 150 | 194.2 | 928.7 | 18% |

Round robin sent about 33% of completed requests to C at every rate, while least connections averaged about 14% and two choices about 23%. For 200 servers behind several balancers, I would choose two choices because it reduces load imbalance using two local comparisons without requiring a globally synchronized view of every server's active connections.

![p99 by picker](chart.svg)

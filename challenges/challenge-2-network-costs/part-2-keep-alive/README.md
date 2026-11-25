# Part 2: Keep-alive

## The idea

Opening a secure connection costs time before the actual request can be answered. Keep-alive leaves a connection open after a response so later requests can use it instead of repeating TCP and TLS setup.

## An everyday comparison

Think of a delivery driver making several stops in one building. Without reuse, they leave after every delivery and must come back through the front desk for the next one; with keep-alive, they stay inside and go straight to the next stop.

## The steps in the code

| Step | What happens | Where |
|---|---|---|
| Choose the target and request count | The default is `https://example.com/` and ten sequential requests. | [`URL_TO_GET` and `COUNT`](./keepalive.js#L7-L8) |
| Open a fresh connection for each request | The first run disables reuse; the HTTP agent's `keepAlive` option follows that setting. | [`fresh` run](./keepalive.js#L10), [`Agent` option](../../../toolkit/net.js#L55-L57) |
| Reuse one connection | The second run enables reuse, with one socket at a time. | [`reused` run](./keepalive.js#L11), [`Agent` option](../../../toolkit/net.js#L57) |
| Time requests and count connections | Each request is timed through response completion; the agent records whether its socket was reused. | [`request loop and timing`](../../../toolkit/net.js#L59-L71) |

## Where the numbers come from

The script sends ten requests in sequence in each mode ([`COUNT` and runs](./keepalive.js#L8-L11)). A request's time starts just before `http.get`/`https.get` and ends when the response body has been consumed; the printed totals add those ten durations. The connection count increments only when a request's socket was not reused, so the two modes should open ten and one connection respectively.

## My results

| Request | New connection ms | Reused connection ms |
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
| **Total** | **3356** | **321** |

The run opened ten connections without reuse and one with reuse. New connections averaged about 336 ms per request, compared with about 32 ms when reusing the connection; a service making frequent calls can avoid repeating most connection setup this way.

![Total time for N requests](chart.svg)

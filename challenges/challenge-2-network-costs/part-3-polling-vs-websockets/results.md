# Part 3: polling vs. WebSockets

| way | got | requests | pushes | bytes | mean delay ms | max delay ms |
|---|---:|---:|---:|---:|---:|---:|
| polling 1 s | 5 | 12 | 0 | 4539 | 604 | 842 |
| long polling | 5 | 6 | 0 | 2222 | 1 | 1 |
| SSE | 5 | 1 | 5 | 715 | 1 | 3 |
| WebSocket | 5 | 1 | 5 | 774 | 1 | 1 |

SSE and WebSocket tied for the lowest reported mean delay at 1 ms; WebSocket's maximum delay was 1 ms versus SSE's 3 ms. SSE and WebSocket also tied for the fewest requests, at one each. I would choose SSE for a delivery tracking screen because updates flow mostly from the server to the screen, and SSE matched WebSocket's request count and mean delay while using fewer bytes in this run.

![Requests per way](chart.svg)

# Part 1: handshakes

Machine and network: Windows machine; network type and location not recorded

Host: example.com

Node.js: v26.13.1

| step | TLS 1.3 ms | round trips | TLS 1.2 ms | round trips |
|---|---:|---:|---:|---:|
| DNS | 1 | 0.0 | 1 | 0.0 |
| TCP | 128 | 1.0 | 130 | 1.0 |
| TLS | 134 | 1.1 | 259 | 2.0 |
| first byte | 135 | 1.1 | 136 | 1.1 |
| total | 397 |  | 525 |  |

One round trip from my machine to the host: about 128 ms.

The measured TLS handshake took about 1.1 round trips for TLS 1.3 and 2.0 for TLS 1.2. Chapter 3.2 predicted one round trip for TLS 1.3 and two for TLS 1.2.

Where my numbers did not match the round-trip count, and why I think so: TLS 1.3 was about 0.1 round trip above the prediction. The script takes medians from five separate connections for each phase, then divides by the median TLS 1.3 TCP time, so those values do not necessarily come from the same connection. Network variation and timing noise can account for the small difference; the displayed milliseconds are also rounded.

![Time for each step](chart.svg)

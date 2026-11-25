# Part 1: Handshakes

## The idea

Before a client can request a page over HTTPS, it resolves the server's name, opens a TCP connection, and then negotiates TLS encryption. Each conversation needs time for messages to travel to the server and back. One there-and-back trip is a round trip (RTT); this experiment measures the stages separately for TLS 1.3 and TLS 1.2.

## An everyday comparison

Imagine calling a shop: first the phone system finds the shop's number (DNS), then you call and wait for someone to answer (TCP), then you agree on a private code (TLS), and finally you ask your question and wait for the first answer (first byte).

## The steps in the code

| Step | What happens | Where |
|---|---|---|
| DNS | The operating system looks up the host's IPv4 address. | [`lookup`](../../../toolkit/net.js#L17) |
| TCP | The socket connects; the time from starting the connection to `connect` is the TCP handshake. | [`connect` handler](../../../toolkit/net.js#L31) |
| TLS | The secure socket finishes negotiating the selected TLS version. | [`secureConnect` handler](../../../toolkit/net.js#L36) |
| First byte | The client sends `HEAD` and measures until response data arrives. | [`data` handler](../../../toolkit/net.js#L41) |

## Where the numbers come from

The script makes five connections for each TLS version and reports the median time for each stage ([`RUNS` and measurement loop](./handshakes.js#L7-L12)). The median TLS 1.3 TCP time, 128 ms in this run, is the one-round-trip ruler; each stage's time divided by that ruler gives its round-trip estimate. Displayed times and ratios are rounded, so a measured handshake can be a little above or below a whole number.

## My results

| Step | TLS 1.3 ms | Round trips | TLS 1.2 ms | Round trips |
|---|---:|---:|---:|---:|
| DNS | 1 | 0.0 | 1 | 0.0 |
| TCP | 128 | 1.0 | 130 | 1.0 |
| TLS | 134 | 1.1 | 259 | 2.0 |
| First byte | 135 | 1.1 | 136 | 1.1 |
| Total | 397 |  | 525 |  |

TLS 1.3's measured handshake was about 1.1 RTT, close to its one-round-trip expectation, while TLS 1.2 took about 2.0 RTT. The full request took 397 ms with TLS 1.3 and 525 ms with TLS 1.2 in this run.

![Time for each step](chart.svg)

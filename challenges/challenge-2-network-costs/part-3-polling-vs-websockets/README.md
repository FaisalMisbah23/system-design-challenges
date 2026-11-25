# Part 3: Polling vs. WebSockets

## The idea

An application that wants updates can ask the server repeatedly, hold a request open until there is news, or keep a server-to-client channel open. This experiment sends the same five chat messages to one client in four ways and compares request counts, traffic, and delivery delay.

## An everyday comparison

Polling is like checking a notice board every minute. Long polling is asking the clerk to call you when something is posted, then asking again; server-sent events (SSE) are like staying on a phone line that only the clerk speaks on; a WebSocket is like keeping a two-way phone conversation open.

## The steps in the code

| Way | What happens | Client function | Server endpoint |
|---|---|---|---|
| Polling | Ask every second whether newer messages exist, even if none do. | [`polling`](./clients.js#L8) | [`/poll`](./chat-server.js#L49) |
| Long polling | Ask once; the server holds the request until a message arrives or the hold times out, then the client asks again. | [`longPolling`](./clients.js#L21) | [`/long`](./chat-server.js#L50) |
| Server-sent events | Keep one HTTP response open and stream each message as an event. | [`serverSentEvents`](./clients.js#L37) | [`/events`](./chat-server.js#L59) |
| WebSocket | Upgrade the HTTP connection and push messages over the open two-way socket. | [`webSocket`](./clients.js#L59) | [`upgrade` handler](./chat-server.js#L74) |
| Measurement controls | Reset the scheduled messages and read the counts; these control requests are excluded from the comparison. | [`control` calls](./realtime.js#L15-L18) | [`/reset` and `/stats`](./chat-server.js#L41) |

## Where the numbers come from

The driver runs each method for 12 seconds, polls at 1-second intervals, and resets the server before each run ([`SECONDS`, `POLL_MS`, and run loop](./realtime.js#L9-L10), [`ways` and loop](./realtime.js#L23-L36)). The server schedules five messages; it increments request counts for client requests and WebSocket upgrades, and counts pushed messages separately. Bytes are measured from socket read/write counters, while each client's delay is the time between the server's `sentAt` timestamp and when the client receives that message ([server counters](./chat-server.js#L18-L28), [byte totals](./chat-server.js#L41-L48), [delay calculation](./clients.js#L4)).

## My results

| Way | Got | Requests | Pushes | Bytes | Mean delay ms | Max delay ms |
|---|---:|---:|---:|---:|---:|---:|
| Polling 1 s | 5 | 12 | 0 | 4539 | 604 | 842 |
| Long polling | 5 | 6 | 0 | 2222 | 1 | 1 |
| SSE | 5 | 1 | 5 | 715 | 1 | 3 |
| WebSocket | 5 | 1 | 5 | 774 | 1 | 1 |

SSE and WebSocket tied for the lowest reported mean delay at 1 ms; WebSocket's maximum delay was 1 ms versus SSE's 3 ms. SSE and WebSocket also tied for the fewest requests, at one each. I would choose SSE for a delivery tracking screen because updates flow mostly from the server to the screen, and SSE matched WebSocket's request count and mean delay while using fewer bytes in this run.

![Requests per way](chart.svg)

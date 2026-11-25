# Challenge 2: Network costs

## 101 glossary

- **Round trip:** The time for a message to travel to another machine and for its answer to come back.
- **Handshake:** The opening exchange that lets two computers establish a connection and agree how to communicate.
- **TLS:** The protocol that encrypts HTTPS traffic and verifies the server's identity.
- **Keep-alive:** Reusing an open connection for later requests instead of closing it after each response.
- **Polling:** Repeatedly asking a server whether new information is available.
- **Long polling:** Asking the server to hold a request until new information arrives, then asking again.
- **Server-sent events:** A one-way stream that lets a server send updates to a browser over an open HTTP connection.
- **WebSocket:** A persistent, upgraded connection that allows both client and server to send messages.

## Parts

- [Part 1: handshakes](./part-1-handshakes/) — run `node challenges/challenge-2-network-costs/part-1-handshakes/handshakes.js`.
- [Part 2: keep-alive](./part-2-keep-alive/) — run `node challenges/challenge-2-network-costs/part-2-keep-alive/keepalive.js`.
- [Part 3: polling vs. WebSockets](./part-3-polling-vs-websockets/) — run `node challenges/challenge-2-network-costs/part-3-polling-vs-websockets/realtime.js`.

# Challenge 3: Load balancer

This challenge builds a small reverse proxy that sends requests to a pool of backend servers, then explores how to distribute work, detect failed servers, and avoid overloading a slower backend. Each part measures a different policy under real requests.

## 101 glossary

- **Load balancer:** A front door that forwards incoming requests to one of several servers.
- **Backend:** A server behind the load balancer that performs the requested work.
- **Health check:** A periodic request that asks a backend whether it can currently serve traffic.
- **Threshold:** The number of consecutive failed or successful health checks required before changing a backend's status.
- **Least connections:** A picker that sends each request to the healthy backend with the fewest requests currently in flight.
- **Power of two choices:** A picker that samples two servers and chooses the less-loaded one, avoiding a need to compare every server.

## Parts

- [Part 1: round robin over one and three backends](./part-1-round-robin/README.md) — [results](./part-1-round-robin/results.md).
- [Part 2: health checks and failover](./part-2-health-checks/README.md) — [results](./part-2-health-checks/results.md).
- [Part 3: two choices](./part-3-two-choices/README.md) — [results](./part-3-two-choices/results.md).

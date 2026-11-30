// A small L7 load balancer: for every request it asks `pick` for a backend,
// forwards the request there and sends the answer back.
import http from "node:http";

const agent = new http.Agent({ keepAlive: true, maxSockets: Infinity });

// backends: [{ name, url }]. pick(healthyPool) returns one entry, or null.
export function startProxy({ backends, pick }) {
  const pool = backends.map((b) => ({ name: b.name, url: b.url, active: 0, healthy: true, served: 0 }));
  let errors = 0;

  const server = http.createServer((req, res) => {
    const healthyPool = pool.filter((b) => b.healthy);
    const backend = healthyPool.length ? pick(healthyPool) : null;
    if (!backend) {
      errors++;
      res.writeHead(503).end("no healthy backend\n");
      return;
    }
    backend.active++; // the request is now in flight on this backend
    let finished = false;
    const finish = () => {
      if (!finished) { finished = true; backend.active--; }
    };
    const target = new URL(req.url, backend.url);
    const upstream = http.request(target, { method: req.method, headers: req.headers, agent }, (answer) => {
      res.writeHead(answer.statusCode, answer.headers);
      answer.pipe(res);
      answer.on("end", () => { backend.served++; finish(); });
    });
    upstream.on("error", () => {
      // The backend refused or dropped the connection: a 502 Bad Gateway.
      finish();
      errors++;
      if (!res.headersSent) res.writeHead(502);
      res.end("bad gateway\n");
    });
    req.pipe(upstream);
  });

  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      resolve({
        url: `http://127.0.0.1:${server.address().port}/`,
        pool,
        errors: () => errors,
        stop: () => { server.closeAllConnections(); server.close(); },
      });
    });
  });
}
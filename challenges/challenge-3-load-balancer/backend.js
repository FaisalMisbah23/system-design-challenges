// One backend server: about SERVICE_MS of work per request, then it answers
// with its own name. GET /health answers at once, without the work.
import http from "node:http";
import { exponential, seededRandom } from "../../toolkit/stats.js";

const NAME = process.env.NAME ?? "backend";
const SERVICE_MS = Number(process.env.SERVICE_MS ?? 10); // average work per request
const PORT = Number(process.env.PORT ?? 0); // 0: any free port
const random = seededRandom([...NAME].reduce((sum, c) => sum + c.charCodeAt(0), 0));

function busyWork(ms) {
  const end = performance.now() + ms;
  while (performance.now() < end) {
    // spin: this loop is the "work", and it blocks, so this is one worker
  }
}

const server = http.createServer((req, res) => {
  if (req.url === "/health") return res.end("ok\n");
  busyWork(exponential(random, SERVICE_MS));
  res.end(`${NAME}\n`);
});

server.listen(PORT, "127.0.0.1", () => {
  const { port } = server.address();
  if (process.send) process.send({ port });
  else console.log(`${NAME} listening on http://127.0.0.1:${port}/ (service ${SERVICE_MS} ms)`);
});
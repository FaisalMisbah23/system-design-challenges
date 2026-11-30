import http from "node:http";

function check(url, timeoutMs) {
  return new Promise((resolve) => {
    const req = http.get(new URL("/health", url), { timeout: timeoutMs }, (res) => {
      res.resume();
      res.on("end", () => resolve(res.statusCode === 200));
    });
    req.on("timeout", () => req.destroy());
    req.on("error", () => resolve(false));
  });
}

export function startHealthChecks(
  pool,
  { everyMs = 500, failAfter = 2, passAfter = 2, timeoutMs = 1000, onChange = () => {} } = {}
) {
  const streaks = new Map(pool.map((backend) => [backend, 0]));
  let running = false;
  let stopped = false;

  const runRound = async () => {
    if (running || stopped) return;
    running = true;
    try {
      const outcomes = await Promise.all(
        pool.map(async (backend) => ({ backend, passed: await check(backend.url, timeoutMs) }))
      );
      if (stopped) return;

      for (const { backend, passed } of outcomes) {
        const previous = streaks.get(backend) ?? 0;
        const streak = passed ? (previous > 0 ? previous + 1 : 1) : (previous < 0 ? previous - 1 : -1);
        streaks.set(backend, streak);

        if (!passed && streak <= -failAfter && backend.healthy !== false) {
          backend.healthy = false;
          onChange(backend);
        } else if (passed && streak >= passAfter && backend.healthy !== true) {
          backend.healthy = true;
          onChange(backend);
        }
      }
    } finally {
      running = false;
    }
  };

  const interval = setInterval(runRound, everyMs);
  runRound();

  return {
    stop() {
      stopped = true;
      clearInterval(interval);
    },
  };
}

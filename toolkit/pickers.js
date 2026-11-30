function requireServers(servers) {
  if (!Array.isArray(servers) || servers.length === 0) {
    throw new RangeError("servers must be a non-empty array");
  }
}

function healthyServers(servers) {
  requireServers(servers);
  const healthy = servers.filter((server) => server.healthy !== false);
  if (healthy.length === 0) {
    throw new RangeError("servers must include a healthy server");
  }
  return healthy;
}

export function createRoundRobin() {
  let next = 0;
  return function pick(servers) {
    requireServers(servers);
    const server = servers[next % servers.length];
    next = (next + 1) % servers.length;
    return server;
  };
}

export function leastConnections(servers) {
  return healthyServers(servers).reduce((least, server) =>
    server.active < least.active ? server : least
  );
}

export function twoChoices(servers, random = Math.random) {
  servers = healthyServers(servers);
  if (servers.length === 1) return servers[0];

  const firstValue = random();
  const secondValue = random();
  if (
    !Number.isFinite(firstValue) || firstValue < 0 || firstValue >= 1 ||
    !Number.isFinite(secondValue) || secondValue < 0 || secondValue >= 1
  ) {
    throw new RangeError("random must return values in [0, 1)");
  }

  const first = Math.floor(firstValue * servers.length);
  const offset = Math.floor(secondValue * (servers.length - 1));
  const second = offset >= first ? offset + 1 : offset;
  return servers[first].active <= servers[second].active
    ? servers[first]
    : servers[second];
}

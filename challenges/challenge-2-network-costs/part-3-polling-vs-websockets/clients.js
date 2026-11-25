// Four ways for a chat app to hear about new messages. Each one runs for
// `ms` milliseconds and returns the messages it got, with each one's delay:
// how long after the server had it the client saw it.
const seen = (got, m) => got.push({ id: m.id, delay: Date.now() - m.sentAt });
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
 
// Polling: ask every `everyMs`, whether or not anything happened.
export async function polling({ base, ms, everyMs }) {
  const got = [];
  let after = 0;
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const list = await (await fetch(`${base}/poll?after=${after}`)).json();
    for (const m of list) { seen(got, m); after = m.id; }
    await sleep(everyMs);
  }
  return got;
}
 
// Long polling: ask, and let the server hold the question until it has news.
export async function longPolling({ base, ms }) {
  const got = [];
  let after = 0;
  const stop = AbortSignal.timeout(ms);
  try {
    while (true) {
      const list = await (await fetch(`${base}/long?after=${after}`, { signal: stop })).json();
      for (const m of list) { seen(got, m); after = m.id; }
    }
  } catch (err) {
    if (err.name !== "TimeoutError") throw err;
  }
  return got;
}
 
// Server-sent events: one request, then read events from the open answer.
export async function serverSentEvents({ base, ms }) {
  const got = [];
  try {
    const res = await fetch(`${base}/events`, { signal: AbortSignal.timeout(ms) });
    const decoder = new TextDecoder();
    let buffer = "";
    for await (const chunk of res.body) {
      buffer += decoder.decode(chunk, { stream: true });
      let end;
      while ((end = buffer.indexOf("\n\n")) >= 0) { // a blank line ends one event
        const data = buffer.slice(0, end).split("\n").find((line) => line.startsWith("data: "));
        buffer = buffer.slice(end + 2);
        if (data) seen(got, JSON.parse(data.slice(6)));
      }
    }
  } catch (err) {
    if (err.name !== "TimeoutError") throw err;
  }
  return got;
}
 
// WebSocket: one upgraded connection; the server pushes each message.
export function webSocket({ base, ms }) {
  return new Promise((resolve, reject) => {
    const got = [];
    const ws = new WebSocket(`${base.replace("http", "ws")}/ws`);
    ws.onmessage = (event) => seen(got, JSON.parse(event.data));
    ws.onerror = () => reject(new Error("the WebSocket failed to open"));
    setTimeout(() => { ws.close(); resolve(got); }, ms);
  });
}
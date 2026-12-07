import api from '../api/api';

// Keeps one live connection to the server (Server-Sent Events over fetch, so the login token
// goes in a header and not in the address). Calls onEvent(name) when the server pushes something.
// Reconnects by itself. Returns a function that closes it.
export function connectLive(onEvent) {
  const token = localStorage.getItem('token');
  if (!token || typeof ReadableStream === 'undefined') return () => {};
  let stopped = false;
  let ctrl = null;
  let wait = 2000;

  async function run() {
    while (!stopped) {
      ctrl = new AbortController();
      try {
        const res = await fetch(api.defaults.baseURL + '/events', {
          headers: { Authorization: 'Bearer ' + token, Accept: 'text/event-stream' },
          signal: ctrl.signal
        });
        if (res.status === 401) return; // token is no longer valid
        if (!res.ok || !res.body) throw new Error('bad response');
        wait = 2000;
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buf = '';
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buf += decoder.decode(value, { stream: true });
          let i;
          while ((i = buf.indexOf('\n\n')) >= 0) {
            const block = buf.slice(0, i);
            buf = buf.slice(i + 2);
            const m = /^event: (.*)$/m.exec(block);
            if (m) onEvent(m[1].trim());
          }
        }
      } catch (err) {
        if (stopped) return;
      }
      if (stopped) return;
      await new Promise((r) => setTimeout(r, wait));
      wait = Math.min(wait * 2, 30000); // wait longer after each failure
    }
  }
  run();
  return () => {
    stopped = true;
    if (ctrl) ctrl.abort();
  };
}

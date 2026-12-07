// Live updates (Server-Sent Events). Each logged in browser keeps one open connection.
// When something changes for a user, push() sends a small message and the page refreshes itself.
const clients = new Map(); // userId -> Set of response objects

function subscribe(userId, res) {
  const id = String(userId);
  if (!clients.has(id)) clients.set(id, new Set());
  clients.get(id).add(res);
  return () => {
    const set = clients.get(id);
    if (!set) return;
    set.delete(res);
    if (set.size === 0) clients.delete(id);
  };
}

function push(userIds, event, data = {}) {
  const payload = 'event: ' + event + '\ndata: ' + JSON.stringify(data) + '\n\n';
  [].concat(userIds).filter(Boolean).map(String).forEach((id) => {
    const set = clients.get(id);
    if (!set) return;
    set.forEach((res) => {
      try { res.write(payload); } catch (err) { set.delete(res); }
    });
  });
}

function connectionCount() {
  let n = 0;
  clients.forEach((set) => { n += set.size; });
  return n;
}

module.exports = { subscribe, push, connectionCount };

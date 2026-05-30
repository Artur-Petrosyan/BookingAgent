const businessSockets = new Map();

export function registerSocket(businessId, ws) {
  const key = businessId.toString();
  if (!businessSockets.has(key)) {
    businessSockets.set(key, new Set());
  }
  businessSockets.get(key).add(ws);

  ws.on('close', () => {
    businessSockets.get(key)?.delete(ws);
  });
}

export function broadcastToBusiness(businessId, payload) {
  const key = businessId.toString();
  const sockets = businessSockets.get(key);
  if (!sockets) return;

  const data = JSON.stringify(payload);
  for (const ws of sockets) {
    if (ws.readyState === 1) {
      ws.send(data);
    }
  }
}

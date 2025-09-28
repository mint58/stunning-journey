const state = global._where2meet || (global._where2meet = { rooms: new Map() });

function nanoid(size=8) {
  const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz-';
  let id = '';
  for (let i=0; i<size; i++) id += chars[Math.floor(Math.random()*chars.length)];
  return id;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();

  if (req.method === 'POST') {
    if (req.url.endsWith('/selections')) {
      const roomId = req.query.roomId || (req.url.match(/rooms\/(\w+)/)||[])[1];
      const room = state.rooms.get(roomId);
      if (!room) return res.status(404).json({ error: 'room_not_found' });
      const body = req.body || {};
      if (!body.userId || !Array.isArray(body.regions)) return res.status(400).json({ error: 'invalid_payload' });
      room.selections.set(body.userId, new Set(body.regions));
      return res.json({ ok: true });
    } else {
      const id = nanoid(8);
      state.rooms.set(id, { id, createdAt: new Date().toISOString(), options: (req.body && req.body.options) || {}, selections: new Map() });
      return res.json({ id });
    }
  }

  if (req.method === 'GET') {
    const url = new URL(req.url, 'http://x');
    const match = url.pathname.match(/rooms\/(\w+)/);
    if (match && !url.pathname.endsWith('/selections')) {
      const roomId = match[1];
      const room = state.rooms.get(roomId);
      if (!room) return res.status(404).json({ error: 'room_not_found' });
      return res.json({ id: room.id, createdAt: room.createdAt, options: room.options });
    }
  }

  return res.status(404).json({ error: 'not_found' });
}
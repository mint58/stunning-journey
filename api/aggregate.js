const state = global._where2meet || (global._where2meet = { rooms: new Map() });

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const url = new URL(req.url, 'http://x');
  const roomId = url.searchParams.get('roomId');
  if (!roomId) return res.status(400).json({ error: 'roomId_required' });
  const room = state.rooms.get(roomId);
  if (!room) return res.status(404).json({ error: 'room_not_found' });

  const users = Array.from(room.selections.keys());
  const sets = Array.from(room.selections.values()).map(s => new Set(s));
  const counts = new Map();
  for (const s of sets) for (const c of s) counts.set(c, (counts.get(c)||0)+1);
  const union = Array.from(counts.keys());
  let intersection = [];
  if (sets.length > 0) {
    const first = sets[0];
    intersection = Array.from(first).filter(code => sets.every(s => s.has(code)));
  }
  const ranked = Array.from(counts.entries()).sort((a,b)=>b[1]-a[1]).map(([code,count])=>({code,count}));

  return res.json({ users, totalUsers: users.length, union, intersection, ranked });
}
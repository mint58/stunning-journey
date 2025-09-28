export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  return res.json({ note: "For production, serve a local code->name dictionary to pretty-print region codes." });
}
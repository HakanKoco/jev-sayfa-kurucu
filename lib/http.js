// API yardımcıları: yöntem kontrolü, basit hız sınırı, gövde boyutu, hata biçimi.
// Hız sınırı sunucu örneği başınadır (Vercel'de soğuk başlatmada sıfırlanır); kötüye kullanıma karşı ilk set.
import { ProviderError } from "./providers.js";

const buckets = new Map(); // ip|route -> { n, reset }
const LIMITS = { compose: 40, tuval: 150, health: 200 };
const WINDOW_MS = 10 * 60 * 1000;

function rateLimited(ip, route) {
  const key = `${ip}|${route}`;
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.reset < now) {
    buckets.set(key, { n: 1, reset: now + WINDOW_MS });
    return false;
  }
  b.n++;
  return b.n > (LIMITS[route] || 60);
}

export function withApi(fn, { route, method = "POST", maxBytes = 200_000 } = {}) {
  return async function handler(req, res) {
    res.setHeader("Cache-Control", "no-store");
    if (req.method !== method) {
      res.setHeader("Allow", method);
      return res.status(405).json({ error: "Yöntem desteklenmiyor." });
    }
    const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "?").split(",")[0].trim();
    if (rateLimited(ip, route)) return res.status(429).json({ error: "Çok fazla istek. Birkaç dakika sonra yeniden dene." });
    let body = req.body;
    if (typeof body === "string") {
      try { body = JSON.parse(body); } catch { body = null; }
    }
    if (method === "POST") {
      const size = Buffer.byteLength(JSON.stringify(body || {}));
      if (!body || typeof body !== "object") return res.status(400).json({ error: "Geçersiz istek gövdesi." });
      if (size > maxBytes) return res.status(413).json({ error: "İstek çok büyük." });
    }
    try {
      const out = await fn(body || {}, req);
      return res.status(200).json(out);
    } catch (e) {
      const status = e instanceof ProviderError || e.status ? e.status || 502 : 500;
      return res.status(status).json({ error: e.message || "Beklenmeyen hata." });
    }
  };
}

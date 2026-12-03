// A small in-memory rate limit for public forms (one backend process).
// Counts requests per visitor IP in a sliding window.

function rateLimit({ windowMs, max, message }) {
  const hits = new Map(); // ip -> timestamps

  // Forget old entries now and then so the map doesn't grow forever
  setInterval(() => {
    const cutoff = Date.now() - windowMs;
    for (const [ip, times] of hits) {
      const recent = times.filter((t) => t > cutoff);
      if (recent.length) hits.set(ip, recent);
      else hits.delete(ip);
    }
  }, windowMs).unref();

  return (req, res, next) => {
    const ip = req.ip || req.socket?.remoteAddress || "unknown";
    const now = Date.now();
    const recent = (hits.get(ip) || []).filter((t) => t > now - windowMs);
    if (recent.length >= max) {
      const retryAfter = Math.ceil((recent[0] + windowMs - now) / 1000);
      res.set("Retry-After", String(retryAfter));
      return res.status(429).json({ message });
    }
    recent.push(now);
    hits.set(ip, recent);
    next();
  };
}

module.exports = rateLimit;

// Per-worker budget for the public demo. Also set a deployment-wide edge limit.
const windows = new Map<string, { until: number; count: number }>();
export function limit(req: Request, category: string, max: number) {
  const ip =
    req.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() || "local";
  const k = category + ":" + ip;
  const now = Date.now();
  if (windows.size > 5000)
    for (const [id, w] of windows) if (w.until <= now) windows.delete(id);
  const window = windows.get(k);
  if (!window || window.until <= now) {
    windows.set(k, { until: now + 60000, count: 1 });
    return false;
  }
  return ++window.count > max;
}

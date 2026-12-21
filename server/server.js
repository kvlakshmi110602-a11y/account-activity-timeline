// Zero-dependency Node.js REST API + demo page. Run: node server/server.js
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const activity = require("../lib/activity");

const PORT = process.env.PORT || 3012;
const send = (res, code, body, type = "application/json") => {
  res.writeHead(code, { "Content-Type": type });
  res.end(type === "application/json" ? JSON.stringify(body) : body);
};
const readBody = (req) => new Promise((resolve) => {
  let data = ""; req.on("data", (c) => (data += c));
  req.on("end", () => { try { resolve(JSON.parse(data || "{}")); } catch { resolve({}); } });
});

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  const q = Object.fromEntries(url.searchParams);
  try {
    if (url.pathname === "/") return send(res, 200, fs.readFileSync(path.join(__dirname, "../public/index.html"), "utf8"), "text/html");
    if (url.pathname === "/api/health") return send(res, 200, { status: "ok", sampleDataOnly: true });
    if (url.pathname === "/api/meta") return send(res, 200, {
      account: activity.ACCOUNT, products: activity.PRODUCTS, categories: activity.CATEGORIES,
      statuses: activity.STATUSES, directions: activity.DIRECTIONS, sorts: activity.SORTS,
      channels: activity.CHANNELS, summary: activity.summarize(),
    });
    if (url.pathname === "/api/summary") return send(res, 200, activity.summarize());
    if (url.pathname === "/api/activities" && req.method === "GET") {
      const out = activity.listActivities(q);
      return send(res, out.ok ? 200 : 422, out);
    }
    if (url.pathname === "/api/export.csv" && req.method === "GET") {
      const out = activity.toCsv(q);
      if (!out.ok) return send(res, 422, out);
      res.writeHead(200, { "Content-Type": "text/csv", "Content-Disposition": 'attachment; filename="account-activity.csv"' });
      return res.end(out.csv);
    }
    const detail = /^\/api\/activities\/([A-Za-z0-9-]+)$/.exec(url.pathname);
    if (detail && req.method === "GET") {
      const out = activity.getActivity(detail[1]);
      return send(res, out.ok ? 200 : out.status || 422, out);
    }
    if (detail && req.method === "PATCH") {
      const out = activity.updateActivity(detail[1], await readBody(req));
      return send(res, out.ok ? 200 : out.status || 422, out);
    }
    return send(res, 404, { ok: false, errors: { path: "not found" } });
  } catch (e) { return send(res, 500, { ok: false, errors: { server: String(e.message || e) } }); }
});
if (require.main === module) server.listen(PORT, () => console.log(`Account Activity Timeline at http://localhost:${PORT}`));
module.exports = server;

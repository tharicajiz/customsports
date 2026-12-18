const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const PORT = Number(process.env.PORT || 8080);
const ROOT = __dirname;
const DATA_FILE = path.join(ROOT, "matches.json");
const MIME = { ".html":"text/html; charset=utf-8", ".css":"text/css; charset=utf-8", ".js":"text/javascript; charset=utf-8", ".json":"application/json; charset=utf-8", ".png":"image/png", ".jpg":"image/jpeg", ".jpeg":"image/jpeg", ".svg":"image/svg+xml" };

function readMatches() {
  try { return JSON.parse(fs.readFileSync(DATA_FILE, "utf8")); }
  catch { return []; }
}
function send(res, status, body, type = "application/json; charset=utf-8") {
  res.writeHead(status, { "Content-Type": type, "Cache-Control":"no-store", "Access-Control-Allow-Origin":"*" });
  res.end(typeof body === "string" ? body : JSON.stringify(body));
}
const server = http.createServer((req, res) => {
  if (req.method === "OPTIONS") {
    res.writeHead(204, { "Access-Control-Allow-Origin":"*", "Access-Control-Allow-Methods":"GET,POST,OPTIONS", "Access-Control-Allow-Headers":"Content-Type" });
    return res.end();
  }
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  if (url.pathname === "/api/matches" && req.method === "GET") return send(res, 200, readMatches());
  if (url.pathname === "/api/matches" && req.method === "POST") {
    let raw = "";
    req.on("data", chunk => { raw += chunk; if (raw.length > 2_000_000) req.destroy(); });
    req.on("end", () => {
      try {
        const data = JSON.parse(raw || "[]");
        if (!Array.isArray(data)) return send(res, 400, { error:"Expected an array of matches" });
        fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
        send(res, 200, { ok:true, count:data.length });
      } catch { send(res, 400, { error:"Invalid JSON payload" }); }
    });
    return;
  }
  let requested = decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname);
  const file = path.resolve(ROOT, "." + requested);
  if (!file.startsWith(ROOT + path.sep) && file !== path.join(ROOT, "index.html")) return send(res, 403, "Forbidden", "text/plain");
  fs.readFile(file, (err, data) => {
    if (err) return send(res, 404, "Not found", "text/plain; charset=utf-8");
    send(res, 200, data, MIME[path.extname(file).toLowerCase()] || "application/octet-stream");
  });
});
server.listen(PORT, "0.0.0.0", () => console.log(`South Zone Results running: http://localhost:${PORT}`));

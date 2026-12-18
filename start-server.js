const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const PORT = Number(process.env.PORT || 8080);
const ROOT = __dirname;
const DATA_FILE = path.join(ROOT, "matches.json");
const OVERLAY_FILE = path.join(ROOT, "overlay-state.json");
const GAME_TITLE_FILE = path.join(ROOT, "game-title.json");
const FIXTURES_FILE = path.join(ROOT, "fixtures.json");
const TOURNAMENT_FILE = path.join(ROOT, "tournament-state.json");
const MIME = { ".html":"text/html; charset=utf-8", ".css":"text/css; charset=utf-8", ".js":"text/javascript; charset=utf-8", ".json":"application/json; charset=utf-8", ".png":"image/png", ".jpg":"image/jpeg", ".jpeg":"image/jpeg", ".svg":"image/svg+xml" };

function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); }
  catch { return fallback; }
}
function writeJsonAtomic(file, data) {
  const temp = file + ".tmp";
  fs.writeFileSync(temp, JSON.stringify(data, null, 2));
  fs.renameSync(temp, file);
}
function send(res, status, body, type = "application/json; charset=utf-8") {
  res.writeHead(status, { "Content-Type": type, "Cache-Control":"no-store", "Access-Control-Allow-Origin":"*" });
  if (Buffer.isBuffer(body)) return res.end(body);
  res.end(typeof body === "string" ? body : JSON.stringify(body));
}
function receiveJson(req, res, callback) {
  let raw = "";
  req.on("data", chunk => {
    raw += chunk;
    if (raw.length > 2_000_000) {
      send(res, 413, { error:"Payload too large" });
      req.destroy();
    }
  });
  req.on("end", () => {
    try { callback(JSON.parse(raw || "{}")); }
    catch { send(res, 400, { error:"Invalid JSON payload" }); }
  });
}
const server = http.createServer((req, res) => {
  if (req.method === "OPTIONS") {
    res.writeHead(204, { "Access-Control-Allow-Origin":"*", "Access-Control-Allow-Methods":"GET,POST,OPTIONS", "Access-Control-Allow-Headers":"Content-Type" });
    return res.end();
  }
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  if (url.pathname === "/api/matches" && req.method === "GET") return send(res, 200, readJson(DATA_FILE, []));
  if (url.pathname === "/api/matches" && req.method === "POST") {
    return receiveJson(req, res, data => {
      if (!Array.isArray(data)) return send(res, 400, { error:"Expected an array of matches" });
      writeJsonAtomic(DATA_FILE, data);
      send(res, 200, { ok:true, count:data.length });
    });
  }
  if (url.pathname === "/api/tournament" && req.method === "GET") return send(res, 200, readJson(TOURNAMENT_FILE, readJson(FIXTURES_FILE, [])));
  if (url.pathname === "/api/tournament" && req.method === "POST") return receiveJson(req, res, data => { if (!Array.isArray(data)) return send(res, 400, { error:"Expected fixture array" }); writeJsonAtomic(TOURNAMENT_FILE, data); send(res, 200, { ok:true, count:data.length }); });
  if (url.pathname === "/api/tournament/reset" && req.method === "POST") { try { fs.unlinkSync(TOURNAMENT_FILE); } catch {} return send(res, 200, readJson(FIXTURES_FILE, [])); }
  // Dedicated Admin Dashboard -> vMix Game Title data channel.
  if (url.pathname === "/api/game-title" && req.method === "GET") return send(res, 200, readJson(GAME_TITLE_FILE, {}));
  if (url.pathname === "/api/game-title" && req.method === "POST") {
    return receiveJson(req, res, data => {
      if (!data || typeof data !== "object" || Array.isArray(data)) return send(res, 400, { error:"Expected game title object" });
      const gameTitle = { sport:String(data.sport || "").trim(), title:String(data.title || "").trim(), gender:String(data.gender || "").trim(), agePreset:String(data.agePreset || "").trim(), customAge:String(data.customAge || "").trim(), category:String(data.category || "").trim(), updatedAt:new Date().toISOString() };
      if (!gameTitle.title || !gameTitle.category) return send(res, 400, { error:"Event title and category are required" });
      writeJsonAtomic(GAME_TITLE_FILE, gameTitle);
      send(res, 200, { ok:true, gameTitle });
    });
  }
  if (url.pathname === "/api/overlay" && req.method === "GET") return send(res, 200, readJson(OVERLAY_FILE, { visible:false, matchId:null }));
  if (url.pathname === "/api/overlay" && req.method === "POST") {
    return receiveJson(req, res, data => {
      const previous = readJson(OVERLAY_FILE, { visible:false, matchId:null, fontScale:1 });
      const requestedScale = Number(data.fontScale);
      const state = {
        ...previous,
        visible: data.visible === undefined ? !!previous.visible : !!data.visible,
        matchId: data.matchId === undefined ? (previous.matchId || null) : (typeof data.matchId === "string" ? data.matchId : null),
        fontScale: Number.isFinite(requestedScale) ? Math.min(1.4, Math.max(0.7, requestedScale)) : (previous.fontScale || 1),
        gameTitle: data.gameTitle && typeof data.gameTitle === "object" ? { ...(previous.gameTitle || {}), ...data.gameTitle } : (previous.gameTitle || null)
      };
      writeJsonAtomic(OVERLAY_FILE, state);
      send(res, 200, { ok:true, ...state });
    });
  }
  let requested;
  try { requested = decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname); }
  catch { return send(res, 400, "Bad URL", "text/plain; charset=utf-8"); }
  const file = path.resolve(ROOT, "." + requested);
  if (!file.startsWith(ROOT + path.sep)) return send(res, 403, "Forbidden", "text/plain; charset=utf-8");
  fs.readFile(file, (err, data) => {
    if (err) return send(res, 404, "Not found", "text/plain; charset=utf-8");
    send(res, 200, data, MIME[path.extname(file).toLowerCase()] || "application/octet-stream");
  });
});
server.listen(PORT, "0.0.0.0", () => console.log(`South Zone Results running: http://localhost:${PORT}`));

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const PORT = Number(process.env.PORT || 4173);
const CONTROL_KEY = process.env.CONTROL_KEY || "";
const PUBLIC_DIR = __dirname;
const DEFAULT_STATE = {
  durationMs: 5 * 60 * 1000,
  remainingMs: 5 * 60 * 1000,
  endAt: null,
  running: false,
  updatedAt: Date.now()
};
const states = new Map();
const clients = new Map();

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host}`);
  const room = sanitizeRoom(url.searchParams.get("room") || "principal");

  if (url.pathname === "/api/state" && request.method === "GET") {
    sendJson(response, publicState(room));
    return;
  }

  if (url.pathname === "/api/state" && request.method === "POST") {
    if (!hasControlAccess(request)) {
      sendJson(response, { error: "unauthorized" }, 401);
      return;
    }

    try {
      const payload = await readJson(request);
      const nextState = applyAction(room, payload);
      broadcast(room);
      sendJson(response, withServerTime(nextState));
    } catch (error) {
      sendJson(response, { error: error.message }, 400);
    }
    return;
  }

  if (url.pathname === "/api/events" && request.method === "GET") {
    connectEvents(room, request, response);
    return;
  }

  serveStatic(url.pathname, response);
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Cronometro rodando em http://0.0.0.0:${PORT}`);
});

function hasControlAccess(request) {
  if (!CONTROL_KEY) return true;
  return request.headers["x-control-key"] === CONTROL_KEY;
}

function applyAction(room, payload) {
  const state = getState(room);
  const now = Date.now();
  const remainingMs = getRemainingMs(state, now);

  if (payload.action === "set") {
    const durationMs = clamp(Number(payload.durationMs), 0, 999 * 60 * 1000 + 59 * 1000);
    return setState(room, {
      durationMs,
      remainingMs: durationMs,
      endAt: null,
      running: false,
      updatedAt: now
    });
  }

  if (payload.action === "start") {
    if (remainingMs <= 0) return state;
    return setState(room, {
      ...state,
      remainingMs,
      endAt: now + remainingMs,
      running: true,
      updatedAt: now
    });
  }

  if (payload.action === "pause") {
    return setState(room, {
      ...state,
      remainingMs,
      endAt: null,
      running: false,
      updatedAt: now
    });
  }

  if (payload.action === "reset") {
    return setState(room, {
      ...state,
      remainingMs: state.durationMs,
      endAt: null,
      running: false,
      updatedAt: now
    });
  }

  throw new Error("acao invalida");
}

function getState(room) {
  if (!states.has(room)) {
    states.set(room, { ...DEFAULT_STATE, updatedAt: Date.now() });
  }

  return states.get(room);
}

function setState(room, state) {
  states.set(room, state);
  return state;
}

function publicState(room) {
  return withServerTime(getState(room));
}

function withServerTime(state) {
  const now = Date.now();
  return {
    ...state,
    remainingMs: getRemainingMs(state, now),
    running: state.running && getRemainingMs(state, now) > 0,
    serverNow: now
  };
}

function getRemainingMs(state, now) {
  if (!state.running || !state.endAt) {
    return Math.max(0, state.remainingMs);
  }

  return Math.max(0, state.endAt - now);
}

function connectEvents(room, request, response) {
  response.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no"
  });

  response.write(`data: ${JSON.stringify(publicState(room))}\n\n`);

  if (!clients.has(room)) {
    clients.set(room, new Set());
  }

  clients.get(room).add(response);

  const heartbeat = setInterval(() => {
    response.write(`data: ${JSON.stringify(publicState(room))}\n\n`);
  }, 15000);

  request.on("close", () => {
    clearInterval(heartbeat);
    clients.get(room)?.delete(response);
  });
}

function broadcast(room) {
  const payload = `data: ${JSON.stringify(publicState(room))}\n\n`;

  for (const client of clients.get(room) || []) {
    client.write(payload);
  }
}

function serveStatic(requestPath, response) {
  const normalizedPath = requestPath === "/" ? "/index.html" : requestPath;
  const filePath = path.normalize(path.join(PUBLIC_DIR, normalizedPath));

  if (!filePath.startsWith(PUBLIC_DIR)) {
    response.writeHead(403);
    response.end("Forbidden");
    return;
  }

  fs.readFile(filePath, (error, content) => {
    if (error) {
      response.writeHead(404);
      response.end("Not found");
      return;
    }

    response.writeHead(200, { "Content-Type": getContentType(filePath) });
    response.end(content);
  });
}

function readJson(request) {
  return new Promise((resolve, reject) => {
    let body = "";

    request.on("data", (chunk) => {
      body += chunk;
      if (body.length > 20_000) {
        request.destroy();
        reject(new Error("payload muito grande"));
      }
    });

    request.on("end", () => {
      try {
        resolve(JSON.parse(body || "{}"));
      } catch {
        reject(new Error("json invalido"));
      }
    });
  });
}

function sendJson(response, data, status = 200) {
  response.writeHead(status, { "Content-Type": "application/json" });
  response.end(JSON.stringify(data));
}

function getContentType(filePath) {
  const extension = path.extname(filePath).toLowerCase();
  const types = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".md": "text/markdown; charset=utf-8"
  };

  return types[extension] || "application/octet-stream";
}

function sanitizeRoom(value) {
  return String(value || "principal")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 40) || "principal";
}

function clamp(value, min, max) {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.floor(value)));
}

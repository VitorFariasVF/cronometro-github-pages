const DEFAULT_STATE = {
  durationMs: 5 * 60 * 1000,
  remainingMs: 5 * 60 * 1000,
  endAt: null,
  running: false,
  updatedAt: Date.now(),
  serverNow: Date.now()
};

const isController = document.body.classList.contains("control-page");
const roomInput = document.getElementById("roomInput");
const room = getRoomName();
const controlKey = getControlKey();
let state = { ...DEFAULT_STATE };
let clockOffsetMs = 0;
let localTimer = null;

startApp();

async function startApp() {
  updateRoomUi();

  if (isController) {
    setupController();
  }

  await loadState();
  connectEvents();
  setInterval(render, 100);
  render();
}

function getRoomName() {
  const params = new URLSearchParams(window.location.search);
  return sanitizeRoom(params.get("room") || localStorage.getItem("cronometro-room") || "principal");
}

function getControlKey() {
  const params = new URLSearchParams(window.location.search);
  const key = params.get("key") || localStorage.getItem("cronometro-control-key") || "";

  if (key) {
    localStorage.setItem("cronometro-control-key", key);
  }

  return key;
}

function sanitizeRoom(value) {
  return String(value || "principal")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 40) || "principal";
}

function updateRoomUi() {
  const viewerLink = document.getElementById("viewerLink");
  const url = new URL("index.html", window.location.href);
  url.searchParams.set("room", room);

  if (viewerLink) {
    viewerLink.href = url.toString();
  }

  if (roomInput) {
    roomInput.value = room;
  }
}

async function loadState() {
  try {
    const response = await fetch(apiUrl("/api/state"));
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    receiveState(await response.json());
    setStatus(`Sincronizado na sala "${room}".`);
  } catch (error) {
    setupLocalFallback();
    setStatus("Servidor indisponivel. Usando teste local neste navegador.");
    console.error(error);
  }
}

function connectEvents() {
  if (!window.EventSource) return;

  const source = new EventSource(apiUrl("/api/events"));

  source.addEventListener("message", (event) => {
    receiveState(JSON.parse(event.data));
    setStatus(`Sincronizado na sala "${room}".`);
  });

  source.addEventListener("error", () => {
    setStatus("Reconectando sincronizacao...");
  });
}

function setupLocalFallback() {
  const storageKey = `cronometro:${room}`;
  const saved = localStorage.getItem(storageKey);

  if (saved) {
    try {
      receiveState(JSON.parse(saved));
    } catch {
      localStorage.removeItem(storageKey);
    }
  }

  window.addEventListener("storage", (event) => {
    if (event.key === storageKey && event.newValue) {
      try {
        receiveState(JSON.parse(event.newValue));
      } catch {
        localStorage.removeItem(storageKey);
      }
    }
  });

  window.localPersist = (nextState) => {
    receiveState({ ...nextState, serverNow: Date.now() });
    localStorage.setItem(storageKey, JSON.stringify(state));
    window.dispatchEvent(new StorageEvent("storage", { key: storageKey, newValue: JSON.stringify(state) }));
  };
}

function setupController() {
  const form = document.getElementById("timeForm");
  const minutesInput = document.getElementById("minutesInput");
  const secondsInput = document.getElementById("secondsInput");

  roomInput.addEventListener("change", () => {
    const nextRoom = sanitizeRoom(roomInput.value);
    localStorage.setItem("cronometro-room", nextRoom);
    window.location.search = `?room=${encodeURIComponent(nextRoom)}${controlKey ? `&key=${encodeURIComponent(controlKey)}` : ""}`;
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const minutes = clamp(Number(minutesInput.value), 0, 999);
    const seconds = clamp(Number(secondsInput.value), 0, 59);
    sendCommand("set", { durationMs: ((minutes * 60) + seconds) * 1000 });
  });

  document.getElementById("startButton").addEventListener("click", () => {
    if (getRemainingMs() > 0) {
      sendCommand("start");
    }
  });

  document.getElementById("pauseButton").addEventListener("click", () => {
    sendCommand("pause");
  });

  document.getElementById("resetButton").addEventListener("click", () => {
    sendCommand("reset");
  });
}

async function sendCommand(action, payload = {}) {
  const localPersist = window.localPersist;

  try {
    const response = await fetch(apiUrl("/api/state"), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Control-Key": controlKey
      },
      body: JSON.stringify({ action, ...payload })
    });

    if (response.status === 401) {
      setStatus("Chave do controlador incorreta. Confira o parametro ?key=.");
      return;
    }

    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    receiveState(await response.json());
  } catch (error) {
    if (typeof localPersist === "function") {
      localPersist(applyLocalAction(action, payload));
    }
    console.error(error);
  }
}

function applyLocalAction(action, payload) {
  const now = Date.now();
  const remainingMs = getRemainingMs();

  if (action === "set") {
    return {
      durationMs: payload.durationMs,
      remainingMs: payload.durationMs,
      endAt: null,
      running: false,
      updatedAt: now
    };
  }

  if (action === "start") {
    return {
      ...state,
      remainingMs,
      endAt: now + remainingMs,
      running: true,
      updatedAt: now
    };
  }

  if (action === "pause") {
    return {
      ...state,
      remainingMs,
      endAt: null,
      running: false,
      updatedAt: now
    };
  }

  return {
    ...state,
    remainingMs: state.durationMs,
    endAt: null,
    running: false,
    updatedAt: now
  };
}

function receiveState(nextState) {
  state = normalizeState(nextState);
  clockOffsetMs = Date.now() - state.serverNow;

  if (state.running && !localTimer) {
    localTimer = setInterval(() => {
      if (getRemainingMs() === 0) {
        clearInterval(localTimer);
        localTimer = null;
      }
    }, 250);
  }
}

function normalizeState(rawState) {
  return {
    durationMs: Math.max(0, Number(rawState.durationMs ?? DEFAULT_STATE.durationMs)),
    remainingMs: Math.max(0, Number(rawState.remainingMs ?? DEFAULT_STATE.remainingMs)),
    endAt: rawState.endAt ? Number(rawState.endAt) : null,
    running: Boolean(rawState.running),
    updatedAt: Number(rawState.updatedAt || Date.now()),
    serverNow: Number(rawState.serverNow || Date.now())
  };
}

function getRemainingMs() {
  if (!state.running || !state.endAt) {
    return Math.max(0, state.remainingMs);
  }

  return Math.max(0, state.endAt - getServerTime());
}

function getServerTime() {
  return Date.now() - clockOffsetMs;
}

function render() {
  const remainingMs = getRemainingMs();
  const text = formatTime(remainingMs);
  const timer = document.getElementById("timer");
  const controllerTimer = document.getElementById("controllerTimer");

  if (timer) {
    timer.textContent = text;
    timer.classList.toggle("finished", remainingMs === 0);
  }

  if (controllerTimer) {
    controllerTimer.textContent = text;
    controllerTimer.classList.toggle("finished", remainingMs === 0);
  }
}

function formatTime(ms) {
  const totalSeconds = Math.ceil(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function apiUrl(path) {
  const url = new URL(path, window.location.href);
  url.searchParams.set("room", room);
  return url.toString();
}

function clamp(value, min, max) {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.floor(value)));
}

function setStatus(message) {
  const status = document.getElementById("status");
  if (status) {
    status.textContent = message;
  }
}

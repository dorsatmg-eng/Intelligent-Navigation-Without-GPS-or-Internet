import { nearestNode, routeBetween } from "../router.js";

const $ = (id) => document.getElementById(id);

const canvas = $("mapCanvas");
const ctx = canvas.getContext("2d");

let graph = null;
let start = null;
let end = null;
let currentRoute = null;
let bounds = null;

const HISTORY_KEY = "smart-route-history";

function message(text) {
  $("message").textContent = text;
}

function setStatus(text) {
  $("connection").textContent = text;
}

function getHistory() {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveHistory(item) {
  const history = getHistory();
  history.unshift(item);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 50)));
  renderHistory();
}

function renderHistory() {
  const list = $("history");
  const history = getHistory();
  list.replaceChildren();

  if (!history.length) {
    const li = document.createElement("li");
    li.className = "muted";
    li.textContent = "هنوز مسیری ذخیره نشده است.";
    list.append(li);
    return;
  }

  for (const item of history) {
    const li = document.createElement("li");
    li.textContent =
      `${item.startLabel} ← ${item.endLabel} | ` +
      `${(item.distanceMeters / 1000).toFixed(2)} کیلومتر`;
    list.append(li);
  }
}

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;

  canvas.width = Math.max(1, Math.round(rect.width * dpr));
  canvas.height = Math.max(1, Math.round(rect.height * dpr));

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawMap();
}

function project(lon, lat) {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;

  if (!bounds) return { x: width / 2, y: height / 2 };

  const padding = 22;
  const dx = Math.max(bounds.maxLon - bounds.minLon, 0.000001);
  const dy = Math.max(bounds.maxLat - bounds.minLat, 0.000001);

  const scale = Math.min(
    (width - padding * 2) / dx,
    (height - padding * 2) / dy
  );

  const mapWidth = dx * scale;
  const mapHeight = dy * scale;

  return {
    x: (width - mapWidth) / 2 + (lon - bounds.minLon) * scale,
    y: (height - mapHeight) / 2 + (bounds.maxLat - lat) * scale
  };
}

function drawLine(coordinates, color, lineWidth) {
  if (!coordinates?.length) return;

  ctx.beginPath();

  coordinates.forEach(([lon, lat], index) => {
    const point = project(lon, lat);

    if (index === 0) ctx.moveTo(point.x, point.y);
    else ctx.lineTo(point.x, point.y);
  });

  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();
}

function drawMap() {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;

  ctx.clearRect(0, 0, width, height);

  if (!graph || !bounds) return;

  for (const edge of graph.edges || []) {
    const coordinates = edge.geometry?.length
      ? edge.geometry
      : null;

    if (coordinates) {
      drawLine(coordinates, "#8bb6ce55", 1);
    }
  }

  if (currentRoute) {
    drawLine(currentRoute.coordinates, "#ffffff", 5);
  }

  for (const selected of [start, end]) {
    if (!selected) continue;

    const point = project(selected.node.lon, selected.node.lat);

    ctx.beginPath();
    ctx.arc(point.x, point.y, 7, 0, Math.PI * 2);
    ctx.fillStyle = selected === start ? "#35df9a" : "#ffca62";
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function calculateBounds() {
  const nodes = graph.nodes || [];

  if (!nodes.length) {
    throw new Error("نقشه هیچ نقطه‌ای ندارد.");
  }

  bounds = {
    minLon: Math.min(...nodes.map(n => n.lon)),
    maxLon: Math.max(...nodes.map(n => n.lon)),
    minLat: Math.min(...nodes.map(n => n.lat)),
    maxLat: Math.max(...nodes.map(n => n.lat))
  };
}

async function loadGraph() {
  try {
    const response = await fetch("/tehran.graph.json");

    if (!response.ok) {
      throw new Error("فایل نقشه تهران پیدا نشد.");
    }

    graph = await response.json();

    if (!Array.isArray(graph.nodes) || !Array.isArray(graph.edges)) {throw new Error("ساختار فایل نقشه معتبر نیست.");
    }

    calculateBounds();

    $("mapNote").hidden = true;
    $("dataStatus").textContent = "داده نقشه بارگذاری شد.";
    setStatus("نقشه آماده است");

    resizeCanvas();
  } catch (error) {
    graph = null;
    setStatus("نقشه نصب نشده");
    $("dataStatus").textContent = error.message;
    $("mapNote").hidden = false;
  }
}

function selectPoint(event) {
  if (!graph) {
    message("ابتدا باید فایل واقعی نقشه تهران نصب شود.");
    return;
  }

  const rect = canvas.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;

  const width = canvas.clientWidth;
  const height = canvas.clientHeight;

  const lon = bounds.minLon +
    ((x - (width - (bounds.maxLon - bounds.minLon) *
    Math.min((width - 44) / (bounds.maxLon - bounds.minLon),
    (height - 44) / (bounds.maxLat - bounds.minLat))) / 2) /
    Math.min((width - 44) / (bounds.maxLon - bounds.minLon),
    (height - 44) / (bounds.maxLat - bounds.minLat)));

  // انتخاب نزدیک‌ترین گره با توجه به موقعیت لمس‌شده
  const dx = bounds.maxLon - bounds.minLon;
  const dy = bounds.maxLat - bounds.minLat;
  const scale = Math.min((width - 44) / dx, (height - 44) / dy);
  const mapWidth = dx * scale;
  const mapHeight = dy * scale;

  const selectedLon = bounds.minLon + (x - (width - mapWidth) / 2) / scale;
  const selectedLat = bounds.maxLat - (y - (height - mapHeight) / 2) / scale;

  if (!Number.isFinite(selectedLon) || !Number.isFinite(selectedLat)) return;

  const mode = $("mode").value;
  const nearest = nearestNode(graph, selectedLat, selectedLon, mode);

  if (!nearest) {
    message("نقطه‌ای در نقشه پیدا نشد.");
    return;
  }

  const selection = $("selection").value;
  const selected = {
    node: nearest.node,
    label: nearest.node.label || String(nearest.node.id)
  };

  if (selection === "start") {
    start = selected;
    $("startLabel").value = selected.label;
    $("selection").value = "end";
    message("مبدأ انتخاب شد. حالا مقصد را انتخاب کنید.");
  } else {
    end = selected;
    $("endLabel").value = selected.label;
    message("مقصد انتخاب شد. حالا محاسبه مسیر را بزنید.");
  }

  currentRoute = null;
  drawMap();
}

function calculateRoute() {
  if (!graph) {
    message("فایل نقشه تهران هنوز نصب نشده است.");
    return;
  }

  if (!start || !end) {
    message("ابتدا مبدأ و مقصد را انتخاب کنید.");
    return;
  }

  try {
    const mode = $("mode").value;

    currentRoute = routeBetween(
      graph,
      start.node.id,
      end.node.id,
      mode
    );

    const distance = Math.round(currentRoute.distanceMeters);

    message(`مسیر پیدا شد. مسافت: ${distance} متر`);

    saveHistory({
      startLabel: start.label,
      endLabel: end.label,
      mode,
      distanceMeters: distance,
      createdAt: Date.now()
    });

    drawMap();
  } catch (error) {
    currentRoute = null;
    message(error.message);
    drawMap();
  }
}

$("routeBtn").addEventListener("click", calculateRoute);

$("swapBtn").addEventListener("click", () => {
  [start, end] = [end, start];

  $("startLabel").value = start?.label || "";
  $("endLabel").value = end?.label || "";

  currentRoute = null;
  drawMap();
  message("مبدأ و مقصد جابه‌جا شدند.");
});

$("resetBtn").addEventListener("click", () => {
  start = null;
  end = null;
  currentRoute = null;

  $("startLabel").value = "";
  $("endLabel").value = "";

  drawMap();
  message("انتخاب‌ها پاک شدند.");
});

$("clearHistory").addEventListener("click", () => {
  localStorage.removeItem(HISTORY_KEY);
  renderHistory();
});

canvas.addEventListener("click", selectPoint);

window.addEventListener("resize", resizeCanvas);

$("mode").addEventListener("change", () => {
  currentRoute = null;
  drawMap();
});

renderHistory();
resizeCanvas();
loadGraph();

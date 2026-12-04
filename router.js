// Dijkstra over a prebuilt local road graph, using a binary min-heap.
// Expected format:
// nodes: [{id, lat, lon, label?}]
// edges: [{from, to, modes:["auto","pedestrian"], weight, geometry:[[lon,lat],...]}]
class MinHeap {
  constructor() { this.items = []; }
  push(item) {
    const a = this.items; a.push(item); let i = a.length - 1;
    while (i > 0) {
      const p = Math.floor((i - 1) / 2);
      if (a[p].priority <= item.priority) break;
      a[i] = a[p]; i = p;
    }
    a[i] = item;
  }
  pop() {
    const a = this.items;
    if (!a.length) return null;
    const root = a[0], last = a.pop();
    if (a.length) {
      let i = 0;
      while (true) {
        let left = i * 2 + 1, right = left + 1, smallest = i;
        if (left < a.length && a[left].priority < a[smallest].priority) smallest = left;
        if (right < a.length && a[right].priority < a[smallest].priority) smallest = right;
        if (smallest === i) break;
        [a[i], a[smallest]] = [a[smallest], a[i]]; i = smallest;
      }
      a[0] = last;
      // Restore heap after placing last at root.
      let j = 0;
      while (true) {
        const l = j * 2 + 1, r = l + 1;
        let s = j;
        if (l < a.length && a[l].priority < a[s].priority) s = l;
        if (r < a.length && a[r].priority < a[s].priority) s = r;
        if (s === j) break;
        [a[j], a[s]] = [a[s], a[j]]; j = s;
      }
    }
    return root;
  }
  get size() { return this.items.length; }
}

export function nearestNode(graph, lat, lon, mode) {
  let best = null, bestDistance = Infinity;
  for (const node of graph.nodes || []) {
    const distance = haversine(lat, lon, node.lat, node.lon);
    if (distance < bestDistance) { bestDistance = distance; best = node; }
  }
  return best ? { node: best, distanceMeters: bestDistance } : null;
}

export function routeBetween(graph, startId, endId, mode) {
  const nodes = new Map((graph.nodes || []).map(n => [String(n.id), n]));
  const start = String(startId), end = String(endId);
  if (!nodes.has(start) || !nodes.has(end)) throw new Error("مبدأ یا مقصد در شبکه راه‌های آفلاین پیدا نشد.");
  if (start === end) throw new Error("مبدأ و مقصد یکسان هستند.");

  const adjacency = new Map();
  for (const id of nodes.keys()) adjacency.set(id, []);
  for (const edge of graph.edges || []) {
    if (!(edge.modes || []).includes(mode)) continue;
    const weight = Number(edge.weight);
    const from = String(edge.from), to = String(edge.to);
    if (!Number.isFinite(weight) || weight <= 0 || !adjacency.has(from) || !adjacency.has(to)) continue;
    adjacency.get(from).push({ to, edge, weight });
    if (edge.oneway !== true) adjacency.get(to).push({ to: from, edge, weight });
  }

  const distances = new Map([[start, 0]]);
  const previous = new Map();
  const settled = new Set();
  const heap = new MinHeap();
  heap.push({ id: start, priority: 0 });

  while (heap.size) {
    const current = heap.pop();
    if (!current || settled.has(current.id)) continue;
    if (current.priority !== distances.get(current.id)) continue;
    if (current.id === end) break;
    settled.add(current.id);
    for (const item of adjacency.get(current.id) || []) {
      if (settled.has(item.to)) continue;
      const candidate = current.priority + item.weight;
      if (candidate < (distances.get(item.to) ?? Infinity)) {
        distances.set(item.to, candidate);
        previous.set(item.to, { from: current.id, edge: item.edge });
        heap.push({ id: item.to, priority: candidate });
      }
    }
  }

  if (!distances.has(end)) throw new Error("بین این دو نقطه مسیر قابل‌دسترسی پیدا نشد.");
  const path = [];
  let cursor = end;
  while (cursor !== start) {
    const step = previous.get(cursor);
    if (!step) throw new Error("بازسازی مسیر ناموفق بود.");
    path.push({ node: nodes.get(cursor), edge: step.edge });
    cursor = step.from;
  }
  path.push({ node: nodes.get(start), edge: null });
  path.reverse();

  const coordinates = [];
  for (let i = 0; i < path.length; i++) {
    const edge = i === 0 ? null : path[i].edge;
    if (edge?.geometry?.length) coordinates.push(...(coordinates.length ? edge.geometry.slice(1) : edge.geometry));
    else coordinates.push([path[i].node.lon, path[i].node.lat]);
  }
  return { mode, distanceMeters: distances.get(end), nodeIds: path.map(p => String(p.node.id)), coordinates };
}

export function haversine(lat1, lon1, lat2, lon2) {
  const toRad = v => v * Math.PI / 180;
  const dLat = toRad(lat2 - lat1), dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

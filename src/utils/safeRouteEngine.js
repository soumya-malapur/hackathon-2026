import { PURI_EDGES, PURI_NODES } from '../data/puriRoadNetwork';

const EARTH_RADIUS_M = 6371000;

export function haversineDistanceMeters(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * EARTH_RADIUS_M * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Distance from a point P to a line segment AB in meters (planar approximation for Puri scale)
function pointToSegmentDistanceMeters(pLat, pLng, aLat, aLng, bLat, bLng) {
  const latScale = 111320;
  const lngScale = 111320 * Math.cos((pLat * Math.PI) / 180);

  const px = pLng * lngScale;
  const py = pLat * latScale;
  const ax = aLng * lngScale;
  const ay = aLat * latScale;
  const bx = bLng * lngScale;
  const by = bLat * latScale;

  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - ax, py - ay);

  let t = ((px - ax) * dx + (py - ay) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const projX = ax + t * dx;
  const projY = ay + t * dy;
  return Math.hypot(px - projX, py - projY);
}

const HAZARD_PENALTY = {
  low: 1.35,
  medium: 2.2,
  high: Infinity,
  critical: Infinity,
};

/**
 * Computes a hazard-aware safe route from an origin coordinate to the nearest
 * open relief shelter with available bed capacity.
 */
export function calculateSafeRoute({ originLat, originLng, travelMode = 'pedestrian', shelters, hazards }) {
  const nodeMap = new Map(PURI_NODES.map((n) => [n.id, n]));
  const verifiedHazards = hazards.filter((h) => h.status === 'verified');

  // Identify open shelters with available capacity
  const openShelters = shelters.filter((s) => s.status !== 'Full' && s.occupancy < s.capacity);
  const openShelterById = new Map(openShelters.map((s) => [s.id, s]));

  // Find nearest node to origin
  let startNode = PURI_NODES[0];
  let minStartDist = Infinity;
  for (const node of PURI_NODES) {
    const d = haversineDistanceMeters(originLat, originLng, node.lat, node.lng);
    if (d < minStartDist) {
      minStartDist = d;
      startNode = node;
    }
  }

  // Build adjacency list with dynamic hazard weights
  const adjacency = new Map();
  for (const node of PURI_NODES) {
    adjacency.set(node.id, []);
  }

  const avoidedHazardsMap = new Map();

  for (const edge of PURI_EDGES) {
    if (travelMode === 'vehicle' && !edge.vehicle) continue;
    if (travelMode === 'pedestrian' && !edge.pedestrian) continue;

    const a = nodeMap.get(edge.from);
    const b = nodeMap.get(edge.to);
    const baseDist = haversineDistanceMeters(a.lat, a.lng, b.lat, b.lng);

    let multiplier = 1;
    let blocked = false;
    const edgeHazards = [];

    for (const hz of verifiedHazards) {
      const distToEdge = pointToSegmentDistanceMeters(hz.lat, hz.lng, a.lat, a.lng, b.lat, b.lng);
      if (distToEdge <= 380) {
        const penalty = HAZARD_PENALTY[hz.severity] ?? 1.5;
        if (penalty === Infinity) {
          blocked = true;
          avoidedHazardsMap.set(hz.id, hz);
        } else {
          multiplier = Math.max(multiplier, penalty);
          edgeHazards.push(hz);
        }
      }
    }

    if (blocked) continue;

    const weight = baseDist * multiplier;
    adjacency.get(edge.from).push({ to: edge.to, weight, baseDist, edgeName: edge.name, edgeHazards });
    adjacency.get(edge.to).push({ to: edge.from, weight, baseDist, edgeName: edge.name, edgeHazards });
  }

  // Dijkstra's shortest safe path from startNode
  const dist = new Map();
  const prev = new Map();
  const visited = new Set();

  for (const node of PURI_NODES) dist.set(node.id, Infinity);
  dist.set(startNode.id, 0);

  while (visited.size < PURI_NODES.length) {
    let curr = null;
    let best = Infinity;
    for (const [id, d] of dist.entries()) {
      if (!visited.has(id) && d < best) {
        best = d;
        curr = id;
      }
    }
    if (curr === null || best === Infinity) break;
    visited.add(curr);

    for (const neighbor of adjacency.get(curr) || []) {
      if (visited.has(neighbor.to)) continue;
      const alt = best + neighbor.weight;
      if (alt < dist.get(neighbor.to)) {
        dist.set(neighbor.to, alt);
        prev.set(neighbor.to, { from: curr, edgeName: neighbor.edgeName, baseDist: neighbor.baseDist, edgeHazards: neighbor.edgeHazards });
      }
    }
  }

  // Select best reachable open shelter node
  let bestTargetNode = null;
  let bestTargetCost = Infinity;
  for (const node of PURI_NODES) {
    if (node.shelterId && openShelterById.has(node.shelterId)) {
      const cost = dist.get(node.id);
      if (cost < bestTargetCost) {
        bestTargetCost = cost;
        bestTargetNode = node;
      }
    }
  }

  if (!bestTargetNode || bestTargetCost === Infinity) {
    return {
      status: 'no_route',
      message: 'No hazard-free route available to an open shelter with current road blocks. Contact SOS dispatch.',
      pathCoordinates: [],
      steps: [],
      avoidedHazards: Array.from(avoidedHazardsMap.values()),
    };
  }

  // Reconstruct path
  const nodePath = [];
  const steps = [];
  let totalMeters = minStartDist;
  let hasCaution = false;

  let cursor = bestTargetNode.id;
  while (cursor) {
    nodePath.unshift(nodeMap.get(cursor));
    const stepInfo = prev.get(cursor);
    if (stepInfo) {
      totalMeters += stepInfo.baseDist;
      if (stepInfo.edgeHazards.length > 0) hasCaution = true;
      steps.unshift({
        road: stepInfo.edgeName,
        from: nodeMap.get(stepInfo.from).name,
        to: nodeMap.get(cursor).name,
        distanceM: Math.round(stepInfo.baseDist),
        caution: stepInfo.edgeHazards.map((h) => `${h.title} (${h.severity})`),
      });
      cursor = stepInfo.from;
    } else {
      cursor = null;
    }
  }

  const pathCoordinates = [
    [originLat, originLng],
    ...nodePath.map((n) => [n.lat, n.lng]),
  ];

  const speedMps = travelMode === 'vehicle' ? 5.5 : 1.25; // ~20 km/h vehicle in flood, ~4.5 km/h walk
  const estimatedMinutes = Math.max(2, Math.round(totalMeters / speedMps / 60));

  return {
    status: hasCaution ? 'caution' : 'optimal',
    targetShelter: openShelterById.get(bestTargetNode.shelterId),
    pathCoordinates,
    steps,
    totalDistanceKm: (totalMeters / 1000).toFixed(2),
    estimatedMinutes,
    travelMode,
    avoidedHazards: Array.from(avoidedHazardsMap.values()),
  };
}

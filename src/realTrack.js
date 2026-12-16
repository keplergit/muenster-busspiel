/**
 * Realistische, stark an die echten Münsteraner Straßenverläufe angelehnte
 * 2D/3D-Streckenführungen (in Metern relativ zum Startpunkt, z. B. Eimermacherweg).
 * Jede Linie hat echte Kurven, Abzweigungen, Haltestellen-Positionen und typische
 * Münster-Landmarks (Kirche St. Josef, Idenbrockplatz, Schulzentrum, Hbf, etc.).
 */

const ROUTE_SHAPES = {
  // Linie 16: Brüningheide -> Eimermacherweg -> Martin-Niemöller-Str. -> Im Moorhock -> Steinfurter Str. -> Hbf -> Mecklenbeck
  '16': {
    closed: true,
    waypoints: [
      { x: 0, z: 0, stop: 'Eimermacherweg', landmark: 'residential' },
      { x: 18, z: -72, landmark: 'residential' },
      { x: 64, z: -125, stop: 'Martin-Niemöller-Straße', landmark: 'bakery' },
      { x: 128, z: -158 },
      { x: 182, z: -198, stop: 'Im Moorhock', landmark: 'park' },
      { x: 210, z: -268 },
      { x: 196, z: -348, stop: 'Steinfurter Straße', landmark: 'residential' },
      { x: 148, z: -418 },
      { x: 74, z: -452, stop: 'Hauptbahnhof', landmark: 'hbf' },
      { x: -16, z: -446 },
      { x: -96, z: -396, stop: 'Mecklenbeck', landmark: 'bakery' },
      { x: -146, z: -312 },
      { x: -142, z: -206, stop: 'Brüningheide', landmark: 'charger' },
      { x: -102, z: -108 },
      { x: -56, z: -48, stop: 'Feldstiegenkamp', landmark: 'residential' }
    ]
  },

  // Linie 9: Eimermacherweg -> Idenbrockplatz -> Kinderhaus Kirche -> Killingstraße -> Sprakel -> Hbf -> Hiltrup
  '9': {
    closed: true,
    waypoints: [
      { x: 0, z: 0, stop: 'Eimermacherweg', landmark: 'residential' },
      { x: -34, z: -68 },
      { x: -24, z: -144, stop: 'Idenbrockplatz', landmark: 'idenbrock' },
      { x: 26, z: -208 },
      { x: 44, z: -278, stop: 'Kinderhaus Kirche', landmark: 'church' },
      { x: 18, z: -348 },
      { x: -36, z: -398, stop: 'Killingstraße', landmark: 'residential' },
      { x: -112, z: -416 },
      { x: -176, z: -368, stop: 'Sprakel Bahnhof', landmark: 'station' },
      { x: -186, z: -272 },
      { x: -134, z: -188, stop: 'Hauptbahnhof', landmark: 'hbf' },
      { x: -112, z: -96 },
      { x: -64, z: -38, stop: 'Hiltrup', landmark: 'bakery' }
    ]
  },

  // Linie 15: Brüningheide -> Kristiansandstraße -> Idenbrockplatz -> Bült -> Hbf -> Albachten
  '15': {
    closed: true,
    waypoints: [
      { x: 0, z: 0, stop: 'Brüningheide', landmark: 'charger' },
      { x: 52, z: -56 },
      { x: 88, z: -128, stop: 'Kristiansandstraße', landmark: 'residential' },
      { x: 74, z: -204 },
      { x: 24, z: -262, stop: 'Idenbrockplatz', landmark: 'idenbrock' },
      { x: -46, z: -312 },
      { x: -92, z: -378, stop: 'Bült', landmark: 'bakery' },
      { x: -144, z: -358 },
      { x: -168, z: -278, stop: 'Hauptbahnhof', landmark: 'hbf' },
      { x: -144, z: -176 },
      { x: -86, z: -96, stop: 'Albachten', landmark: 'park' },
      { x: -44, z: -34 }
    ]
  },

  // Linie 17: Kinderhaus Schulzentrum -> Am Burloh -> Ermlandweg -> Heidkamp -> Idenbrockplatz -> Zentrum Nord -> Hbf
  '17': {
    closed: true,
    waypoints: [
      { x: 0, z: 0, stop: 'Kinderhaus Schulzentrum', landmark: 'school' },
      { x: 48, z: -54 },
      { x: 102, z: -98, stop: 'Am Burloh', landmark: 'residential' },
      { x: 146, z: -164 },
      { x: 132, z: -242, stop: 'Ermlandweg', landmark: 'park' },
      { x: 76, z: -298, stop: 'Heidkamp', landmark: 'residential' },
      { x: 6, z: -316, stop: 'Idenbrockplatz', landmark: 'idenbrock' },
      { x: -72, z: -294 },
      { x: -124, z: -222, stop: 'Zentrum Nord', landmark: 'station' },
      { x: -126, z: -124 },
      { x: -72, z: -48, stop: 'Hauptbahnhof', landmark: 'hbf' }
    ]
  },

  // Linie 6: Kinderhaus Schulzentrum -> Coerde -> Zentrum Nord -> Hbf -> Gremmendorf -> Hiltrup
  '6': {
    closed: true,
    waypoints: [
      { x: 0, z: 0, stop: 'Kinderhaus Schulzentrum', landmark: 'school' },
      { x: 66, z: -42 },
      { x: 134, z: -98, stop: 'Coerde', landmark: 'residential' },
      { x: 158, z: -186 },
      { x: 112, z: -268, stop: 'Zentrum Nord', landmark: 'station' },
      { x: 34, z: -324, stop: 'Hauptbahnhof', landmark: 'hbf' },
      { x: -58, z: -318 },
      { x: -118, z: -246, stop: 'Gremmendorf', landmark: 'bakery' },
      { x: -112, z: -144 },
      { x: -58, z: -64, stop: 'Hiltrup', landmark: 'park' }
    ]
  },

  // Linie N81: NachtBus Eimermacherweg -> Idenbrockplatz -> Schulzentrum -> Brüningheide -> Hbf
  'N81': {
    closed: true,
    waypoints: [
      { x: 0, z: 0, stop: 'Eimermacherweg', landmark: 'residential' },
      { x: 42, z: -68 },
      { x: 24, z: -148, stop: 'Idenbrockplatz', landmark: 'idenbrock' },
      { x: -42, z: -206 },
      { x: -102, z: -252, stop: 'Kinderhaus Schulzentrum', landmark: 'school' },
      { x: -146, z: -184 },
      { x: -134, z: -96, stop: 'Brüningheide', landmark: 'charger' },
      { x: -72, z: -36, stop: 'Hauptbahnhof', landmark: 'hbf' }
    ]
  },

  // Ringlinie 33 (Münster-Ring im Uhrzeigersinn ↻)
  '33': {
    closed: true,
    waypoints: [
      { x: 0, z: 0, stop: 'Hauptbahnhof', landmark: 'hbf' },
      { x: -76, z: -28 },
      { x: -146, z: -88, stop: 'Ludgeriplatz', landmark: 'bakery' },
      { x: -184, z: -176 },
      { x: -162, z: -272, stop: 'Coesfelder Kreuz', landmark: 'school' },
      { x: -94, z: -346 },
      { x: 0, z: -372, stop: 'Franz-Hitze-Haus', landmark: 'park' },
      { x: 96, z: -342 },
      { x: 162, z: -268, stop: 'Cheruskerring', landmark: 'church' },
      { x: 182, z: -172 },
      { x: 142, z: -84, stop: 'Hansaring', landmark: 'bakery' },
      { x: 74, z: -24 }
    ]
  },

  // Ringlinie 34 (Münster-Ring gegen Uhrzeigersinn ↺)
  '34': {
    closed: true,
    waypoints: [
      { x: 0, z: 0, stop: 'Hauptbahnhof', landmark: 'hbf' },
      { x: 74, z: -24 },
      { x: 142, z: -84, stop: 'Hansaring', landmark: 'bakery' },
      { x: 182, z: -172 },
      { x: 162, z: -268, stop: 'Cheruskerring', landmark: 'church' },
      { x: 96, z: -342 },
      { x: 0, z: -372, stop: 'Franz-Hitze-Haus', landmark: 'park' },
      { x: -94, z: -346 },
      { x: -162, z: -272, stop: 'Coesfelder Kreuz', landmark: 'school' },
      { x: -184, z: -176 },
      { x: -146, z: -88, stop: 'Ludgeriplatz', landmark: 'bakery' },
      { x: -76, z: -28 }
    ]
  }
};

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (
    2 * p1 +
    (-p0 + p2) * t +
    (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
    (-p0 + 3 * p1 - 3 * p2 + p3) * t3
  );
}

const trackCache = new Map();

/**
 * Builds a smooth arc-length parameterized real track for any Münster route!
 */
export function getRealTrack(routeId) {
  if (trackCache.has(routeId)) return trackCache.get(routeId);

  const def = ROUTE_SHAPES[routeId] || ROUTE_SHAPES['16'];
  const pts = def.waypoints;
  const n = pts.length;
  const SAMPLES_PER_SEG = 24;

  const samples = [];
  const stops = [];
  const landmarks = [];
  let totalLength = 0;

  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];

    if (p1.stop) {
      stops.push({
        name: p1.stop,
        dist: totalLength,
        x: p1.x,
        z: p1.z,
        landmark: p1.landmark || 'residential'
      });
    }
    if (p1.landmark) {
      landmarks.push({
        type: p1.landmark,
        dist: totalLength,
        x: p1.x,
        z: p1.z
      });
    }

    for (let s = 0; s < SAMPLES_PER_SEG; s++) {
      const t = s / SAMPLES_PER_SEG;
      const x = catmullRom(p0.x, p1.x, p2.x, p3.x, t);
      const z = catmullRom(p0.z, p1.z, p2.z, p3.z, t);
      if (samples.length > 0) {
        const prev = samples[samples.length - 1];
        totalLength += Math.hypot(x - prev.x, z - prev.z);
      }
      samples.push({ x, z, dist: totalLength });
    }
  }

  // Close loop length
  const first = samples[0];
  const last = samples[samples.length - 1];
  totalLength += Math.hypot(first.x - last.x, first.z - last.z);

  // Precompute tangent & right normal at each sample
  for (let i = 0; i < samples.length; i++) {
    const prev = samples[(i - 1 + samples.length) % samples.length];
    const next = samples[(i + 1) % samples.length];
    const dx = next.x - prev.x;
    const dz = next.z - prev.z;
    const len = Math.hypot(dx, dz) || 1;
    samples[i].tx = dx / len;
    samples[i].tz = dz / len;
    // Right-hand normal when looking along (tx, tz) in XZ plane (Y up): (-tz, tx)
    samples[i].rx = -samples[i].tz;
    samples[i].rz = samples[i].tx;
  }

  // Compute bounding box for minimap & 2D top-down camera
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  samples.forEach((s) => {
    if (s.x < minX) minX = s.x;
    if (s.x > maxX) maxX = s.x;
    if (s.z < minZ) minZ = s.z;
    if (s.z > maxZ) maxZ = s.z;
  });

  const track = {
    routeId,
    samples,
    stops,
    landmarks,
    totalLength,
    bounds: { minX, maxX, minZ, maxZ }
  };
  trackCache.set(routeId, track);
  return track;
}

/**
 * Sample position, forward tangent, right normal, and curvature at any distance along the real track.
 */
export function sampleRealTrack(track, distMeters, reversed = false) {
  const L = track.totalLength;
  let d = ((distMeters % L) + L) % L;
  if (reversed) d = (L - d) % L;

  const samples = track.samples;
  // Binary search by dist
  let lo = 0;
  let hi = samples.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (samples[mid].dist <= d) lo = mid;
    else hi = mid - 1;
  }

  const a = samples[lo];
  const b = samples[(lo + 1) % samples.length];
  const segLen = lo === samples.length - 1 ? L - a.dist : b.dist - a.dist;
  const f = segLen > 0.0001 ? Math.max(0, Math.min(1, (d - a.dist) / segLen)) : 0;

  const x = a.x + (b.x - a.x) * f;
  const z = a.z + (b.z - a.z) * f;
  let tx = a.tx + (b.tx - a.tx) * f;
  let tz = a.tz + (b.tz - a.tz) * f;
  const tLen = Math.hypot(tx, tz) || 1;
  tx /= tLen;
  tz /= tLen;

  if (reversed) {
    tx = -tx;
    tz = -tz;
  }

  const rx = -tz;
  const rz = tx;
  // Yaw in Three.js where bus local forward is -Z:
  // forward = (-sin(yaw), -cos(yaw)) => yaw = atan2(-tx, -tz)
  const yaw = Math.atan2(-tx, -tz);

  // Curvature estimate for automatic steering wheel movement in curves
  const bNext = samples[(lo + 4) % samples.length];
  const cross = a.tx * bNext.tz - a.tz * bNext.tx;
  const curve = reversed ? -cross : cross;

  return { x, z, tx, tz, rx, rz, yaw, curve, distOnLoop: d };
}

export function getRealTrackStopStatus(track, distMeters, reversed = false) {
  const L = track.totalLength;
  let d = ((distMeters % L) + L) % L;
  if (reversed) d = (L - d) % L;

  let nearest = track.stops[0];
  let bestAbs = Infinity;
  let nextStop = track.stops[0];
  let bestAhead = Infinity;
  let prevStop = track.stops[0];
  let bestBehind = Infinity;

  for (const st of track.stops) {
    const rawDiff = st.dist - d;
    const wrapped = ((rawDiff + L * 1.5) % L) - L * 0.5;
    if (Math.abs(wrapped) < bestAbs) {
      bestAbs = Math.abs(wrapped);
      nearest = st;
    }
    const ahead = reversed ? ((d - st.dist + L) % L) : ((st.dist - d + L) % L);
    if (ahead > 4 && ahead < bestAhead) {
      bestAhead = ahead;
      nextStop = st;
    }
    const behind = reversed ? ((st.dist - d + L) % L) : ((d - st.dist + L) % L);
    if (behind >= 0 && behind < bestBehind) {
      bestBehind = behind;
      prevStop = st;
    }
  }

  const segTotal = bestBehind + bestAhead;
  const progressToNext = segTotal > 1 ? bestBehind / segTotal : 0;

  return {
    nearStop: bestAbs < 14,
    nearestStopName: nearest ? nearest.name : 'Eimermacherweg',
    nextStopName: bestAbs < 14 && nearest ? nearest.name : (nextStop ? nextStop.name : 'Eimermacherweg'),
    upcomingStopName: nextStop ? nextStop.name : 'Eimermacherweg',
    upcomingStopKey: nextStop ? `${nextStop.name}_${Math.round(nextStop.dist)}` : 'stop_0',
    progressToNext
  };
}

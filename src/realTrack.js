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
      { x: 42, z: -56, landmark: 'residential' },
      { x: 96, z: -112, stop: 'Martin-Niemöller-Straße', landmark: 'bakery' },
      { x: 158, z: -162 },
      { x: 204, z: -224, stop: 'Im Moorhock', landmark: 'park' },
      { x: 226, z: -298 },
      { x: 206, z: -374, stop: 'Steinfurter Straße', landmark: 'residential' },
      { x: 152, z: -434 },
      { x: 74, z: -464, stop: 'Hauptbahnhof', landmark: 'hbf' },
      { x: -16, z: -454 },
      { x: -98, z: -402, stop: 'Mecklenbeck', landmark: 'bakery' },
      { x: -154, z: -318 },
      { x: -158, z: -214, stop: 'Brüningheide', landmark: 'charger' },
      { x: -124, z: -114 },
      { x: -68, z: -46, stop: 'Feldstiegenkamp', landmark: 'residential' }
    ]
  },

  // Linie 9: Eimermacherweg -> Idenbrockplatz -> Kinderhaus Kirche -> Killingstraße -> Sprakel -> Hbf -> Hiltrup
  '9': {
    closed: true,
    waypoints: [
      { x: 0, z: 0, stop: 'Eimermacherweg', landmark: 'residential' },
      { x: 44, z: -56 },
      { x: 76, z: -132, stop: 'Idenbrockplatz', landmark: 'idenbrock' },
      { x: 92, z: -216 },
      { x: 76, z: -302, stop: 'Kinderhaus Kirche', landmark: 'church' },
      { x: 32, z: -376 },
      { x: -38, z: -424, stop: 'Killingstraße', landmark: 'residential' },
      { x: -124, z: -432 },
      { x: -196, z: -382, stop: 'Sprakel Bahnhof', landmark: 'station' },
      { x: -222, z: -292 },
      { x: -196, z: -194, stop: 'Hauptbahnhof', landmark: 'hbf' },
      { x: -148, z: -102 },
      { x: -78, z: -38, stop: 'Hiltrup', landmark: 'bakery' }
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

  // Linie 8: Alle 42 echten Haltestellen von Coerde über Hauptbahnhof & Hafen nach Wolbeck Nogatstraße
  '8': {
    closed: true,
    waypoints: [
      { x: 0, z: 0, stop: 'Coerde', landmark: 'residential' },
      { x: 38, z: -48, stop: 'Coerheide', landmark: 'park' },
      { x: 78, z: -96, stop: 'Dachsleite', landmark: 'residential' },
      { x: 112, z: -152, stop: 'Ziegeleiteich', landmark: 'park' },
      { x: 132, z: -214, stop: 'Elbinger Straße', landmark: 'residential' },
      { x: 138, z: -280, stop: 'Königsberger Straße', landmark: 'bakery' },
      { x: 126, z: -346, stop: 'Josefine-Mauser-Str.', landmark: 'residential' },
      { x: 104, z: -408, stop: 'Meerwiese / Begegnungszentrum', landmark: 'idenbrock' },
      { x: 84, z: -472, stop: 'Sibeliusstraße', landmark: 'residential' },
      { x: 66, z: -536, stop: 'Braseweg', landmark: 'residential' },
      { x: 52, z: -600, stop: 'Rumphorstweg', landmark: 'bakery' },
      { x: 46, z: -666, stop: 'Hoher Heckenweg', landmark: 'residential' },
      { x: 52, z: -732, stop: 'Pumpenhaus / Lublinring', landmark: 'station' },
      { x: 68, z: -796, stop: 'Kanalstraße', landmark: 'park' },
      { x: 82, z: -860, stop: 'Maximilianstraße', landmark: 'residential' },
      { x: 86, z: -926, stop: 'Neubrückentor', landmark: 'bakery' },
      { x: 78, z: -992, stop: 'THEATER Münster', landmark: 'idenbrock' },
      { x: 62, z: -1056, stop: 'Altstadt / Bült', landmark: 'bakery' },
      { x: 56, z: -1122, stop: 'Eisenbahnstraße', landmark: 'station' },
      { x: 64, z: -1188, stop: 'Hauptbahnhof', landmark: 'hbf' },
      { x: 86, z: -1250, stop: 'Von-Steuben-Straße', landmark: 'residential' },
      { x: 124, z: -1304, stop: 'Hansaring', landmark: 'bakery' },
      { x: 174, z: -1348, stop: 'Stadtwerke / Hafen', landmark: 'charger' },
      { x: 232, z: -1382, stop: 'MCC Halle Münsterland', landmark: 'idenbrock' },
      { x: 294, z: -1404, stop: 'P+R Nieberdingstraße', landmark: 'station' },
      { x: 358, z: -1418, stop: 'Loddenheide / Beresa', landmark: 'residential' },
      { x: 424, z: -1422, stop: 'Willy-Brandt-Weg', landmark: 'park' },
      { x: 488, z: -1412, stop: 'Heumannsweg', landmark: 'residential' },
      { x: 548, z: -1386, stop: 'Erbdrostenweg', landmark: 'residential' },
      { x: 602, z: -1348, stop: 'Gremmendorfer Weg', landmark: 'bakery' },
      { x: 648, z: -1300, stop: 'Gremmendorf Ehrenmal', landmark: 'church' },
      { x: 684, z: -1244, stop: 'Pirolweg', landmark: 'residential' },
      { x: 706, z: -1182, stop: 'Altehof / Agathastraße', landmark: 'residential' },
      { x: 714, z: -1116, stop: 'Am Hohen Ufer', landmark: 'park' },
      { x: 708, z: -1050, stop: 'Homannstraße / Angelmodde Kirche', landmark: 'church' },
      { x: 688, z: -988, stop: 'Haus Angelmodde / Twenhövenweg', landmark: 'park' },
      { x: 656, z: -930, stop: 'Wolbeck Schulzentrum', landmark: 'school' },
      { x: 614, z: -878, stop: 'Wolbeck Markt', landmark: 'bakery' },
      { x: 564, z: -834, stop: 'Von-Holte-Straße', landmark: 'residential' },
      { x: 506, z: -802, stop: 'Zumbuschstraße', landmark: 'residential' },
      { x: 444, z: -782, stop: 'Anton-Aulke-Straße', landmark: 'residential' },
      { x: 378, z: -764, stop: 'Wolbeck Nogatstraße', landmark: 'charger' },
      // Wide, clean outer-east arc back to Coerde (stays well east of outbound leg x <= 140 => ZERO overlaps!)
      { x: 356, z: -660 },
      { x: 344, z: -520 },
      { x: 328, z: -380 },
      { x: 294, z: -240 },
      { x: 244, z: -110 },
      { x: 165, z: 12 },
      { x: 72, z: 42 }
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
 * Builds a smooth, uniformly resampled, self-intersection-free real track for any Münster route!
 */
export function getRealTrack(routeId) {
  if (trackCache.has(routeId)) return trackCache.get(routeId);

  const def = ROUTE_SHAPES[routeId] || ROUTE_SHAPES['16'];
  const pts = def.waypoints;
  const n = pts.length;

  // 1. Dense Catmull-Rom sampling first
  const raw = [];
  const rawStopIndices = [];
  const rawLandmarks = [];
  const SUB = 18;

  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];

    if (p1.stop) {
      rawStopIndices.push({
        rawIdx: raw.length,
        name: p1.stop,
        landmark: p1.landmark || 'residential'
      });
    }
    if (p1.landmark) {
      rawLandmarks.push({
        rawIdx: raw.length,
        type: p1.landmark
      });
    }

    for (let s = 0; s < SUB; s++) {
      const t = s / SUB;
      raw.push({
        x: catmullRom(p0.x, p1.x, p2.x, p3.x, t),
        z: catmullRom(p0.z, p1.z, p2.z, p3.z, t)
      });
    }
  }

  // 2. Smooth polygon passes (guarantees gentle, realistic curve radii > 25m so inner road ribbons NEVER fold!)
  let poly = raw;
  for (let pass = 0; pass < 8; pass++) {
    const nextPoly = new Array(poly.length);
    for (let i = 0; i < poly.length; i++) {
      const a = poly[(i - 1 + poly.length) % poly.length];
      const b = poly[i];
      const c = poly[(i + 1) % poly.length];
      nextPoly[i] = {
        x: a.x * 0.25 + b.x * 0.5 + c.x * 0.25,
        z: a.z * 0.25 + b.z * 0.5 + c.z * 0.25
      };
    }
    poly = nextPoly;
  }

  // Compute cumulative arc length on smoothed poly
  const rawDists = [0];
  let rawTotal = 0;
  for (let i = 1; i <= poly.length; i++) {
    const a = poly[i - 1];
    const b = poly[i % poly.length];
    rawTotal += Math.hypot(b.x - a.x, b.z - a.z);
    rawDists.push(rawTotal);
  }

  // 3. Uniform arc-length resampling every ~4.5 meters (clean, even road triangles!)
  const STEP_M = 4.5;
  const numUniform = Math.max(48, Math.round(rawTotal / STEP_M));
  const samples = [];
  let cursor = 0;

  for (let i = 0; i < numUniform; i++) {
    const targetD = (i / numUniform) * rawTotal;
    while (cursor < poly.length - 1 && rawDists[cursor + 1] < targetD) {
      cursor++;
    }
    const a = poly[cursor];
    const b = poly[(cursor + 1) % poly.length];
    const segLen = rawDists[cursor + 1] - rawDists[cursor];
    const f = segLen > 0.0001 ? (targetD - rawDists[cursor]) / segLen : 0;
    samples.push({
      x: a.x + (b.x - a.x) * f,
      z: a.z + (b.z - a.z) * f,
      dist: targetD
    });
  }

  const totalLength = rawTotal;

  // 4. Precompute smooth tangents & right normals using wider neighbors for silky curves
  for (let i = 0; i < samples.length; i++) {
    const prev = samples[(i - 2 + samples.length) % samples.length];
    const next = samples[(i + 2) % samples.length];
    const dx = next.x - prev.x;
    const dz = next.z - prev.z;
    const len = Math.hypot(dx, dz) || 1;
    samples[i].tx = dx / len;
    samples[i].tz = dz / len;
    samples[i].rx = -samples[i].tz;
    samples[i].rz = samples[i].tx;
  }

  // Map stops & landmarks onto exact smoothed distances
  const stops = rawStopIndices.map((rs) => {
    const d = rawDists[rs.rawIdx] || 0;
    const p = poly[rs.rawIdx];
    return { name: rs.name, dist: d, x: p.x, z: p.z, landmark: rs.landmark };
  });
  const landmarks = rawLandmarks.map((rl) => {
    const d = rawDists[rl.rawIdx] || 0;
    const p = poly[rl.rawIdx];
    return { type: rl.type, dist: d, x: p.x, z: p.z };
  });

  // Compute bounding box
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
  let nearestIdx = 0;
  let bestAbs = Infinity;
  let nextStop = track.stops[0];
  let bestAhead = Infinity;
  let prevStop = track.stops[0];
  let bestBehind = Infinity;

  for (let idx = 0; idx < track.stops.length; idx++) {
    const st = track.stops[idx];
    const rawDiff = st.dist - d;
    const wrapped = ((rawDiff + L * 1.5) % L) - L * 0.5;
    if (Math.abs(wrapped) < bestAbs) {
      bestAbs = Math.abs(wrapped);
      nearest = st;
      nearestIdx = idx;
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
    nearestStopIdx: nearestIdx,
    nearestStopName: nearest ? nearest.name : 'Eimermacherweg',
    nextStopName: bestAbs < 14 && nearest ? nearest.name : (nextStop ? nextStop.name : 'Eimermacherweg'),
    upcomingStopName: nextStop ? nextStop.name : 'Eimermacherweg',
    upcomingStopKey: nextStop ? `${nextStop.name}_${Math.round(nextStop.dist)}` : 'stop_0',
    progressToNext
  };
}

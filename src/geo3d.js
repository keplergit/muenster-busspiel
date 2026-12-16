import * as THREE from 'three';

const roundedCache = new Map();

/**
 * Creates a smooth, beveled rounded-box BufferGeometry (replaces harsh 90-degree BoxGeometry!).
 * Cached by dimensions so performance stays silky 60fps on tablets.
 */
export function createRoundedBoxGeometry(width, height, depth, radius = 0.14, smoothness = 3) {
  const r = Math.min(radius, width * 0.45, height * 0.45, depth * 0.45);
  const key = `${width.toFixed(2)}_${height.toFixed(2)}_${depth.toFixed(2)}_${r.toFixed(2)}_${smoothness}`;
  if (roundedCache.has(key)) return roundedCache.get(key);

  const shape = new THREE.Shape();
  const eps = 0.00001;
  const r0 = Math.max(eps, r - eps);
  const w = width - 2 * r;
  const h = height - 2 * r;

  shape.absarc(-w / 2, -h / 2, r0, Math.PI, Math.PI * 1.5, false);
  shape.absarc(w / 2, -h / 2, r0, Math.PI * 1.5, Math.PI * 2, false);
  shape.absarc(w / 2, h / 2, r0, 0, Math.PI * 0.5, false);
  shape.absarc(-w / 2, h / 2, r0, Math.PI * 0.5, Math.PI, false);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(eps, depth - 2 * r),
    bevelEnabled: true,
    bevelSegments: smoothness * 2,
    steps: 1,
    bevelSize: r0,
    bevelThickness: r,
    curveSegments: smoothness * 2
  });

  geo.center();
  roundedCache.set(key, geo);
  return geo;
}

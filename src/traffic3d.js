import * as THREE from 'three';
import { createRoundedBoxGeometry } from './geo3d.js';

/**
 * Creates detailed 3D models for oncoming Münster traffic:
 * car, truck, bus, garbage (AWM with orange beacon), fire (with roof ladder & blue beacons),
 * ambulance (RTW with red cross & blue beacons), police (NRW silver-blue-neon with lightbar).
 * Local forward direction is -Z (same convention as player bus).
 */
export function createTrafficVehicle3D(vehicle) {
  const g = new THREE.Group();
  const wheels = [];
  const beaconsA = [];
  const beaconsB = [];

  const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7, roughness: 0.25 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.1, metalness: 0.55 });
  const headMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });

  const addWheel = (x, z, r = 0.42) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.28, 16), tireMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(x, r, z);
    w.castShadow = true;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.52, r * 0.52, 0.3, 12), rimMat);
    w.add(rim);
    g.add(w);
    wheels.push(w);
  };

  const addBeacon = (x, y, z, hexColor, groupList) => {
    const mat = new THREE.MeshStandardMaterial({
      color: hexColor,
      emissive: hexColor,
      emissiveIntensity: 0.2,
      roughness: 0.2
    });
    const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.22, 12), mat);
    dome.position.set(x, y, z);
    g.add(dome);
    groupList.push(mat);
  };

  if (vehicle.type === 'car' || vehicle.type === 'police') {
    const isPol = vehicle.type === 'police';
    const bodyCol = isPol ? 0xe2e8f0 : parseInt(vehicle.color.replace('#', ''), 16);
    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyCol, roughness: 0.3, metalness: 0.25 });

    // Rounded aerodynamic car body & cabin
    const lower = new THREE.Mesh(createRoundedBoxGeometry(1.92, 0.7, 4.35, 0.16, 3), bodyMat);
    lower.position.set(0, 0.72, 0);
    lower.castShadow = true;
    g.add(lower);

    const cabin = new THREE.Mesh(createRoundedBoxGeometry(1.66, 0.62, 2.25, 0.18, 3), bodyMat);
    cabin.position.set(0, 1.32, 0.15);
    cabin.castShadow = true;
    g.add(cabin);

    // Windows
    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.44, 1.85), glassMat);
    sideWin.position.set(0, 1.32, 0.15);
    g.add(sideWin);
    const frontWin = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.52, 0.08), glassMat);
    frontWin.position.set(0, 1.3, -0.98);
    frontWin.rotation.x = 0.32;
    g.add(frontWin);

    if (isPol) {
      // NRW Police blue + neon-yellow stripes + roof lightbar!
      const polBlue = new THREE.MeshStandardMaterial({ color: 0x005ca9, roughness: 0.3 });
      const neonYel = new THREE.MeshStandardMaterial({ color: 0xbef264, emissive: 0x84cc16, emissiveIntensity: 0.25 });
      const stripeB = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.32, 4.2), polBlue);
      stripeB.position.set(0, 0.74, 0);
      const stripeY = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.11, 4.22), neonYel);
      stripeY.position.set(0, 0.94, 0);
      const barBase = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.09, 0.28), darkMat);
      barBase.position.set(0, 1.65, 0.05);
      g.add(stripeB, stripeY, barBase);
      addBeacon(-0.45, 1.76, 0.05, 0x38bdf8, beaconsA);
      addBeacon(0.45, 1.76, 0.05, 0x2563eb, beaconsB);
    }

    // Headlights & taillights
    [-0.68, 0.68].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.06), headMat);
      hl.position.set(lx, 0.76, -2.16);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.06), tailMat);
      tl.position.set(lx, 0.76, 2.16);
      g.add(hl, tl);
    });

    addWheel(-0.92, -1.3, 0.38);
    addWheel(0.92, -1.3, 0.38);
    addWheel(-0.92, 1.32, 0.38);
    addWheel(0.92, 1.32, 0.38);
  } else if (vehicle.type === 'ambulance') {
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.32 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 });
    const yelMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 });

    const cab = new THREE.Mesh(createRoundedBoxGeometry(2.12, 1.78, 1.95, 0.18, 3), whiteMat);
    cab.position.set(0, 1.35, -2.0);
    cab.castShadow = true;
    const box = new THREE.Mesh(createRoundedBoxGeometry(2.3, 2.16, 4.12, 0.14, 3), whiteMat);
    box.position.set(0, 1.62, 0.95);
    box.castShadow = true;
    const stripeR = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.34, 4.14), redMat);
    stripeR.position.set(0, 1.05, 0.95);
    const stripeY = new THREE.Mesh(new THREE.BoxGeometry(2.33, 0.14, 4.15), yelMat);
    stripeY.position.set(0, 0.82, 0.95);
    const wind = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.85, 0.08), glassMat);
    wind.position.set(0, 1.68, -2.96);

    // Red crosses on both sides
    [-1.16, 1.16].forEach((sx) => {
      const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.72, 0.22), redMat);
      c1.position.set(sx, 1.95, 0.95);
      const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.72), redMat);
      c2.position.set(sx, 1.95, 0.95);
      g.add(c1, c2);
    });

    g.add(cab, box, stripeR, stripeY, wind);
    addBeacon(-0.68, 2.34, -2.3, 0x38bdf8, beaconsA);
    addBeacon(0.68, 2.34, -2.3, 0x2563eb, beaconsB);
    addBeacon(0, 2.8, 2.6, 0x38bdf8, beaconsA);

    addWheel(-1.05, -2.05, 0.45);
    addWheel(1.05, -2.05, 0.45);
    addWheel(-1.05, 1.6, 0.45);
    addWheel(1.05, 1.6, 0.45);
  } else if (vehicle.type === 'fire') {
    const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.28, metalness: 0.15 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
    const shutterMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.5, roughness: 0.35 });

    const body = new THREE.Mesh(createRoundedBoxGeometry(2.46, 2.32, 7.62, 0.16, 3), redMat);
    body.position.set(0, 1.72, 0);
    body.castShadow = true;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.49, 0.34, 7.64), whiteMat);
    stripe.position.set(0, 0.95, 0);
    const wind = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.05, 0.1), glassMat);
    wind.position.set(0, 2.05, -3.82);

    // Equipment roller shutters on sides
    [-1.24, 1.24].forEach((sx) => {
      for (const sz of [-0.4, 2.1]) {
        const sh = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.25, 1.8), shutterMat);
        sh.position.set(sx, 1.85, sz);
        g.add(sh);
      }
    });

    // 3D Roof Ladder!
    [-0.36, 0.36].forEach((lx) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 5.4), rimMat);
      rail.position.set(lx, 3.02, 0.7);
      g.add(rail);
    });
    for (let lz = -1.7; lz <= 3.1; lz += 0.6) {
      const rung = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.06, 0.06), rimMat);
      rung.position.set(0, 3.02, lz);
      g.add(rung);
    }

    g.add(body, stripe, wind);
    addBeacon(-0.85, 2.98, -3.2, 0x38bdf8, beaconsA);
    addBeacon(0.85, 2.98, -3.2, 0x2563eb, beaconsB);
    addBeacon(0, 2.98, 3.3, 0x38bdf8, beaconsB);

    addWheel(-1.18, -2.4, 0.5);
    addWheel(1.18, -2.4, 0.5);
    addWheel(-1.18, 2.2, 0.5);
    addWheel(1.18, 2.2, 0.5);
  } else if (vehicle.type === 'garbage') {
    // AWM Münster Garbage Truck with orange-white body, rear compactor & flashing ORANGE beacons!
    const orangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });

    const cab = new THREE.Mesh(createRoundedBoxGeometry(2.36, 2.12, 2.02, 0.18, 3), orangeMat);
    cab.position.set(0, 1.6, -2.6);
    cab.castShadow = true;
    const wind = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.95, 0.1), glassMat);
    wind.position.set(0, 1.98, -3.62);

    const compactor = new THREE.Mesh(createRoundedBoxGeometry(2.44, 2.36, 4.42, 0.15, 3), whiteMat);
    compactor.position.set(0, 1.82, 0.65);
    compactor.castShadow = true;
    const stripeO = new THREE.Mesh(new THREE.BoxGeometry(2.46, 0.58, 4.44), orangeMat);
    stripeO.position.set(0, 1.5, 0.65);

    const hopper = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.65, 1.4), orangeMat);
    hopper.position.set(0, 1.4, 3.35);
    hopper.rotation.x = 0.25;

    g.add(cab, wind, compactor, stripeO, hopper);
    addBeacon(-0.7, 2.76, -2.8, 0xfb923c, beaconsA);
    addBeacon(0.7, 2.76, -2.8, 0xf97316, beaconsB);
    addBeacon(0, 3.1, 2.6, 0xfb923c, beaconsA);

    addWheel(-1.14, -2.55, 0.48);
    addWheel(1.14, -2.55, 0.48);
    addWheel(-1.14, 1.2, 0.48);
    addWheel(1.14, 1.2, 0.48);
    addWheel(-1.14, 2.45, 0.48);
    addWheel(1.14, 2.45, 0.48);
  } else if (vehicle.type === 'truck') {
    const cabCol = parseInt(vehicle.color.replace('#', ''), 16);
    const cabMat = new THREE.MeshStandardMaterial({ color: cabCol, roughness: 0.35 });
    const boxMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.5 });

    const cab = new THREE.Mesh(createRoundedBoxGeometry(2.36, 2.16, 2.12, 0.18, 3), cabMat);
    cab.position.set(0, 1.62, -2.7);
    cab.castShadow = true;
    const wind = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.95, 0.1), glassMat);
    wind.position.set(0, 2.0, -3.76);
    const cargo = new THREE.Mesh(createRoundedBoxGeometry(2.48, 2.66, 5.62, 0.12, 2), boxMat);
    cargo.position.set(0, 1.98, 1.2);
    cargo.castShadow = true;
    g.add(cab, wind, cargo);

    addWheel(-1.15, -2.6, 0.48);
    addWheel(1.15, -2.6, 0.48);
    addWheel(-1.15, 1.5, 0.48);
    addWheel(1.15, 1.5, 0.48);
    addWheel(-1.15, 2.8, 0.48);
    addWheel(1.15, 2.8, 0.48);
  } else {
    // Oncoming Stadtwerke Münster Bus!
    const swBlue = new THREE.MeshStandardMaterial({ color: 0x005ca9, roughness: 0.28, metalness: 0.18 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35 });
    const lower = new THREE.Mesh(createRoundedBoxGeometry(2.52, 1.22, 8.85, 0.16, 3), swBlue);
    lower.position.set(0, 1.06, 0);
    lower.castShadow = true;
    const upper = new THREE.Mesh(createRoundedBoxGeometry(2.48, 1.22, 8.75, 0.14, 3), darkMat);
    upper.position.set(0, 2.24, 0);
    const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.98, 7.8), glassMat);
    sideGlass.position.set(0, 2.24, 0);
    const roof = new THREE.Mesh(createRoundedBoxGeometry(2.42, 0.28, 8.65, 0.12, 3), whiteMat);
    roof.position.set(0, 2.94, 0);
    const led = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.24, 0.08), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    led.position.set(0, 2.72, -4.4);
    g.add(lower, upper, sideGlass, roof, led);

    addWheel(-1.22, -2.7, 0.5);
    addWheel(1.22, -2.7, 0.5);
    addWheel(-1.22, 2.6, 0.5);
    addWheel(1.22, 2.6, 0.5);
  }

  return { group: g, wheels, beaconsA, beaconsB };
}

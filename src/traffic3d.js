import * as THREE from 'three';
import { createRoundedBoxGeometry } from './geo3d.js';
import {
  createChevronRearTexture,
  createPoliceSideTexture,
  createRtwSideTexture
} from './textures3d.js';

let cachedPolSideTex = null;
let cachedRtwSideTex = null;
let cachedChevronTex = null;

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

  if (vehicle.type === 'police') {
    // Authentic Polizei NRW / Münster Mercedes-Benz Vito Patrol Van (Silver + RAL 5017 Blue + VESBA Neon-Yellow!)
    if (!cachedPolSideTex) cachedPolSideTex = createPoliceSideTexture();
    if (!cachedChevronTex) cachedChevronTex = createChevronRearTexture();

    const silverMat = new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.26, metalness: 0.42 });
    const polBlueMat = new THREE.MeshStandardMaterial({ color: 0x005ca9, roughness: 0.28, metalness: 0.2 });
    const polSideMat = new THREE.MeshStandardMaterial({ map: cachedPolSideTex, roughness: 0.28, metalness: 0.25 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.85, roughness: 0.18 });

    // Lower van body with silver/blue/neon POLIZEI NRW side branding
    const lowerMats = [polSideMat, polSideMat, silverMat, darkMat, polBlueMat, polBlueMat];
    const lower = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.94, 4.95), lowerMats);
    lower.position.set(0, 0.88, 0.1);
    lower.castShadow = true;
    g.add(lower);

    // Aerodynamic sloped front hood (Mercedes Vito nose)
    const hood = new THREE.Mesh(createRoundedBoxGeometry(1.98, 0.62, 1.25, 0.16, 3), polBlueMat);
    hood.position.set(0, 0.94, -2.05);
    hood.rotation.x = 0.14;
    hood.castShadow = true;
    g.add(hood);

    // Rounded high van roof & dark panoramic side windows
    const upper = new THREE.Mesh(createRoundedBoxGeometry(1.94, 0.9, 3.85, 0.16, 3), silverMat);
    upper.position.set(0, 1.72, 0.62);
    upper.castShadow = true;
    g.add(upper);

    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.68, 3.4), glassMat);
    sideWin.position.set(0, 1.7, 0.62);
    g.add(sideWin);

    const frontWin = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.84, 0.08), glassMat);
    frontWin.position.set(0, 1.66, -1.36);
    frontWin.rotation.x = 0.34;
    g.add(frontWin);

    // Grille + Mercedes chrome bar + LED headlights + BLUE grill front flashers!
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.3, 0.08), darkMat);
    grille.position.set(0, 0.78, -2.66);
    const chromeBar = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.05, 0.1), chromeMat);
    chromeBar.position.set(0, 0.82, -2.67);
    g.add(grille, chromeBar);

    [-0.72, 0.72].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.18, 0.08), headMat);
      hl.position.set(lx, 0.86, -2.64);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.56, 0.08), tailMat);
      tl.position.set(lx * 1.15, 1.1, 2.58);
      g.add(hl, tl);
    });
    // Front grill blue LED flashers!
    addBeacon(-0.32, 0.76, -2.7, 0x38bdf8, beaconsB);
    addBeacon(0.32, 0.76, -2.7, 0x2563eb, beaconsA);

    // Side mirrors
    [-1.12, 1.12].forEach((mx) => {
      const mir = new THREE.Mesh(createRoundedBoxGeometry(0.18, 0.24, 0.14, 0.04, 2), darkMat);
      mir.position.set(mx, 1.44, -1.25);
      g.add(mir);
    });

    // Sleek Hänsch DBS LED Lightbar on roof (white center + dual bright blue LED pods!)
    const barCenter = new THREE.Mesh(createRoundedBoxGeometry(0.65, 0.14, 0.3, 0.04, 2), chromeMat);
    barCenter.position.set(0, 2.24, -0.55);
    g.add(barCenter);
    addBeacon(-0.56, 2.26, -0.55, 0x38bdf8, beaconsA);
    addBeacon(0.56, 2.26, -0.55, 0x2563eb, beaconsB);

    // Rear warning chevron strip
    const rearWarn = new THREE.Mesh(
      new THREE.PlaneGeometry(1.6, 0.42),
      new THREE.MeshStandardMaterial({ map: cachedChevronTex, roughness: 0.4 })
    );
    rearWarn.position.set(0, 0.8, 2.59);
    g.add(rearWarn);

    addWheel(-0.98, -1.55, 0.4);
    addWheel(0.98, -1.55, 0.4);
    addWheel(-0.98, 1.65, 0.4);
    addWheel(0.98, 1.65, 0.4);
  } else if (vehicle.type === 'car') {
    const bodyCol = parseInt(vehicle.color.replace('#', ''), 16);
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
    // Authentic Feuerwehr Münster RTW (Mercedes Sprinter + WAS/GSF White Box + Red/Yellow Chevron + Integrated LEDs!)
    if (!cachedRtwSideTex) cachedRtwSideTex = createRtwSideTexture();
    if (!cachedChevronTex) cachedChevronTex = createChevronRearTexture();

    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.28, metalness: 0.1 });
    const rtwSideMat = new THREE.MeshStandardMaterial({ map: cachedRtwSideTex, roughness: 0.3 });
    const chevronMat = new THREE.MeshStandardMaterial({ map: cachedChevronTex, roughness: 0.35 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.32 });

    // Mercedes Sprinter rounded cab + sloped nose
    const cab = new THREE.Mesh(createRoundedBoxGeometry(2.12, 1.72, 1.75, 0.18, 3), whiteMat);
    cab.position.set(0, 1.32, -1.95);
    cab.castShadow = true;
    const nose = new THREE.Mesh(createRoundedBoxGeometry(2.04, 0.72, 0.95, 0.16, 3), whiteMat);
    nose.position.set(0, 0.92, -2.85);
    nose.rotation.x = 0.15;
    nose.castShadow = true;
    const redHoodBand = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.24, 0.85), redMat);
    redHoodBand.position.set(0, 0.95, -2.86);
    redHoodBand.rotation.x = 0.15;

    const wind = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.92, 0.08), glassMat);
    wind.position.set(0, 1.75, -2.65);
    wind.rotation.x = 0.26;

    // Sprinter grille + headlights + blue LED front flashers
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.36, 0.08), darkMat);
    grille.position.set(0, 0.82, -3.32);
    [-0.78, 0.78].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.08), headMat);
      hl.position.set(lx, 0.88, -3.3);
      g.add(hl);
    });
    addBeacon(-0.34, 0.82, -3.35, 0x38bdf8, beaconsB);
    addBeacon(0.34, 0.82, -3.35, 0x2563eb, beaconsA);

    // Side mirrors
    [-1.2, 1.2].forEach((mx) => {
      const mir = new THREE.Mesh(createRoundedBoxGeometry(0.16, 0.34, 0.12, 0.04, 2), darkMat);
      mir.position.set(mx, 1.56, -2.25);
      g.add(mir);
    });

    // Large WAS/GSF Medical Box with FEUERWEHR MÜNSTER / RETTUNGSDIENST 112 branding + Rear Chevron!
    const boxMats = [rtwSideMat, rtwSideMat, whiteMat, darkMat, chevronMat, whiteMat];
    const box = new THREE.Mesh(new THREE.BoxGeometry(2.36, 2.24, 4.35), boxMats);
    box.position.set(0, 1.66, 1.05);
    box.castShadow = true;

    // Rounded aerodynamic roof spoiler overhang above cab with integrated corner blue LEDs!
    const roofCap = new THREE.Mesh(createRoundedBoxGeometry(2.34, 0.34, 4.85, 0.14, 3), whiteMat);
    roofCap.position.set(0, 2.86, 0.8);
    roofCap.castShadow = true;

    const frontSpoiler = new THREE.Mesh(createRoundedBoxGeometry(2.2, 0.56, 0.9, 0.16, 3), redMat);
    frontSpoiler.position.set(0, 2.52, -1.55);

    g.add(cab, nose, redHoodBand, wind, grille, box, roofCap, frontSpoiler);

    // Integrated modern blue LED beacons at front & rear corners of the WAS roof!
    addBeacon(-0.88, 2.66, -1.92, 0x38bdf8, beaconsA);
    addBeacon(0.88, 2.66, -1.92, 0x2563eb, beaconsB);
    addBeacon(-0.88, 2.92, 3.12, 0x2563eb, beaconsB);
    addBeacon(0.88, 2.92, 3.12, 0x38bdf8, beaconsA);

    addWheel(-1.08, -2.15, 0.45);
    addWheel(1.08, -2.15, 0.45);
    addWheel(-1.08, 1.7, 0.45);
    addWheel(1.08, 1.7, 0.45);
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

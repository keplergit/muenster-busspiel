import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function createRoadTexture() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');

  // Asphalt base
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle asphalt grain
  for (let i = 0; i < 6000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = Math.random() > 0.5 ? 65 : 38;
    ctx.fillStyle = `rgba(${v},${v + 8},${v + 18},0.35)`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle tire wear tracks
  ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
  ctx.fillRect(95, 0, 42, 512);
  ctx.fillRect(175, 0, 42, 512);
  ctx.fillRect(295, 0, 42, 512);
  ctx.fillRect(375, 0, 42, 512);

  // Outer white edge lines
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(14, 0, 8, 512);
  ctx.fillRect(490, 0, 8, 512);

  // Dashed center line
  ctx.fillStyle = '#f8fafc';
  for (let y = 16; y < 512; y += 128) {
    ctx.fillRect(251, y, 10, 68);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 24);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBikeLaneTexture() {
  const c = makeCanvas(128, 512);
  const ctx = c.getContext('2d');

  // Münster characteristic red bike path
  ctx.fillStyle = '#b94a3e';
  ctx.fillRect(0, 0, 128, 512);

  // Subtle paver lines
  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  ctx.lineWidth = 1;
  for (let y = 0; y < 512; y += 16) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(128, y);
    ctx.stroke();
  }

  // White bicycle icon painted on lane
  ctx.strokeStyle = 'rgba(255,255,255,0.82)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(42, 260, 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(86, 260, 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(42, 260);
  ctx.lineTo(64, 240);
  ctx.lineTo(86, 260);
  ctx.moveTo(64, 240);
  ctx.lineTo(60, 224);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 18);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBrickTexture(baseHex = '#a64b2a', mortarHex = '#d6cfc7') {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = mortarHex;
  ctx.fillRect(0, 0, 256, 256);

  const rows = 16;
  const cols = 8;
  const rh = 256 / rows;
  const cw = 256 / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw / 2);
    for (let col = -1; col <= cols; col++) {
      ctx.fillStyle = baseHex;
      ctx.fillRect(col * cw + offset + 1.5, r * rh + 1.5, cw - 3, rh - 3);
      // Slight tonal variation per brick
      const shade = ((r * 7 + col * 13) % 5 - 2) * 0.04;
      ctx.fillStyle = shade > 0 ? `rgba(255,255,255,${shade})` : `rgba(0,0,0,${-shade})`;
      ctx.fillRect(col * cw + offset + 1.5, r * rh + 1.5, cw - 3, rh - 3);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGrassTexture() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');

  // Rich meadow base
  ctx.fillStyle = '#4a9e56';
  ctx.fillRect(0, 0, 512, 512);

  // Organic grass patches & clover shading
  for (let i = 0; i < 450; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 10 + Math.random() * 26;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(60, 145, 72, 0.22)' : 'rgba(105, 185, 92, 0.2)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine grass blade strokes
  for (let i = 0; i < 4800; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(34, 110, 48, 0.4)' : 'rgba(134, 212, 118, 0.35)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 4, y - 4 - Math.random() * 5);
    ctx.stroke();
  }

  // Tiny sparse white daisies & yellow buttercups
  for (let i = 0; i < 38; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(254, 240, 138, 0.85)' : 'rgba(255, 255, 255, 0.82)';
    ctx.beginPath();
    ctx.arc(x, y, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(36, 36);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createRoofTileTexture(baseHex = '#9c3a20') {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  const rows = 12;
  const cols = 10;
  const rh = 256 / rows;
  const cw = 256 / cols;

  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cw / 2);
    for (let col = -1; col <= cols; col++) {
      const tx = col * cw + off;
      const ty = r * rh;
      // Scalloped clay roof tile shading
      const grad = ctx.createLinearGradient(tx, ty, tx, ty + rh);
      grad.addColorStop(0, 'rgba(255,255,255,0.14)');
      grad.addColorStop(0.75, 'rgba(0,0,0,0.04)');
      grad.addColorStop(1, 'rgba(0,0,0,0.28)');
      ctx.fillStyle = grad;
      ctx.fillRect(tx, ty, cw - 1, rh - 1);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSidewalkTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, 256, 256);

  const step = 64;
  for (let y = 0; y < 256; y += step) {
    for (let x = 0; x < 256; x += step) {
      const shade = ((x + y) % 128 === 0) ? 0.03 : -0.02;
      ctx.fillStyle = shade > 0 ? `rgba(255,255,255,${shade})` : `rgba(15,23,42,${-shade})`;
      ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
      ctx.strokeStyle = 'rgba(71, 85, 105, 0.28)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, step, step);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 32);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPoliceSideTexture() {
  const c = makeCanvas(512, 192);
  const ctx = c.getContext('2d');

  // Silver metallic base
  const grad = ctx.createLinearGradient(0, 0, 0, 192);
  grad.addColorStop(0, '#f1f5f9');
  grad.addColorStop(0.5, '#cbd5e1');
  grad.addColorStop(1, '#94a3b8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 192);

  // NRW Police RAL 5017 traffic-blue side band
  ctx.fillStyle = '#005ca9';
  ctx.fillRect(0, 52, 512, 92);

  // VESBA neon-yellow high-visibility stripes (top & bottom of blue band)
  ctx.fillStyle = '#d9f99d';
  ctx.fillRect(0, 42, 512, 12);
  ctx.fillStyle = '#bef264';
  for (let x = 14; x < 500; x += 48) {
    ctx.fillRect(x, 148, 30, 10);
  }

  // Crisp white POLIZEI lettering + NRW badge star
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 56px system-ui, -apple-system, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('POLIZEI', 112, 98);

  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(62, 98, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#005ca9';
  ctx.font = '900 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('NRW', 62, 99);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createRtwSideTexture() {
  const c = makeCanvas(512, 256);
  const ctx = c.getContext('2d');

  // Clean MB Uni-White ambulance box
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 512, 256);

  // ECE 104 reflective yellow contour stripe along top & bottom
  ctx.fillStyle = '#facc15';
  ctx.fillRect(8, 10, 496, 10);
  ctx.fillRect(8, 236, 496, 10);

  // Bright fluorescent red Feuerwehr Münster band
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(0, 138, 512, 68);

  // Bold "FEUERWEHR MÜNSTER" & "RETTUNGSDIENST 112"
  ctx.fillStyle = '#dc2626';
  ctx.font = '900 32px system-ui, -apple-system, sans-serif';
  ctx.fillText('FEUERWEHR MÜNSTER', 26, 62);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 34px system-ui, -apple-system, sans-serif';
  ctx.fillText('RETTUNGSDIENST', 26, 182);

  ctx.fillStyle = '#fef08a';
  ctx.font = '900 44px ui-monospace, monospace';
  ctx.fillText('112', 396, 186);

  // Red Cross emblem top right
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(430, 32, 18, 54);
  ctx.fillRect(412, 50, 54, 18);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createChevronRearTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 256, 256);

  // Red-yellow diagonal chevron warning stripes (German emergency rear standard!)
  ctx.fillStyle = '#ef4444';
  for (let y = -256; y < 512; y += 44) {
    ctx.beginPath();
    ctx.moveTo(0, y + 64);
    ctx.lineTo(128, y);
    ctx.lineTo(256, y + 64);
    ctx.lineTo(256, y + 86);
    ctx.lineTo(128, y + 22);
    ctx.lineTo(0, y + 86);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createLedMatrixTexture(lineNum, destText) {
  const c = makeCanvas(512, 96);
  const ctx = c.getContext('2d');

  // Deep matte black LED housing
  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, 512, 96);

  // Subtle LED dot grid
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  for (let x = 4; x < 512; x += 6) {
    for (let y = 4; y < 96; y += 6) {
      ctx.fillRect(x, y, 2, 2);
    }
  }

  // Modern Stadtwerke Münster WHITE LED display!
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = '#bae6fd';
  ctx.shadowBlur = 10;
  ctx.font = '900 58px ui-monospace, "Segoe UI", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(lineNum), 18, 50);

  // Divider
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(118, 16, 4, 64);

  // Destination text
  ctx.fillStyle = '#f8fafc';
  ctx.shadowColor = '#bae6fd';
  ctx.shadowBlur = 8;
  ctx.font = '800 36px ui-monospace, "Segoe UI", sans-serif';
  ctx.fillText(String(destText).slice(0, 17), 136, 51);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBusSideBrandingTexture(isElectric, lineNum) {
  const c = makeCanvas(1024, 256);
  const ctx = c.getContext('2d');

  // Classic Stadtwerke Münster vibrant blue
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#006bc2');
  grad.addColorStop(0.65, '#005ca9');
  grad.addColorStop(1, '#004885');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 256);

  // Dynamic sweeping white & light-blue / green Münster wave stripe
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, 175);
  ctx.quadraticCurveTo(380, 125, 1024, 152);
  ctx.lineTo(1024, 184);
  ctx.quadraticCurveTo(380, 162, 0, 206);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = isElectric ? '#22c55e' : '#38bdf8';
  ctx.beginPath();
  ctx.moveTo(0, 204);
  ctx.quadraticCurveTo(380, 160, 1024, 182);
  ctx.lineTo(1024, 206);
  ctx.quadraticCurveTo(380, 184, 0, 224);
  ctx.closePath();
  ctx.fill();

  // Brand typography
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 44px system-ui, -apple-system, sans-serif';
  ctx.fillText('STADTWERKE MÜNSTER', 46, 98);

  ctx.fillStyle = isElectric ? '#bbf7d0' : '#bae6fd';
  ctx.font = '700 26px system-ui, -apple-system, sans-serif';
  ctx.fillText(
    isElectric ? '⚡ 100% ELEKTROBUS • EMISSIONSFREI IN KINDERHAUS' : `LINIE ${lineNum} • MOBIL IN MÜNSTER`,
    48,
    136
  );

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createStopSignTexture(stopName, lineNum) {
  const c = makeCanvas(256, 320);
  const ctx = c.getContext('2d');

  // Modern Stadtwerke Münster blue-anthracite mast plate
  ctx.fillStyle = '#005ca9';
  ctx.fillRect(0, 0, 256, 320);

  // Yellow H circle
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(128, 72, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#15803d';
  ctx.stroke();

  ctx.fillStyle = '#15803d';
  ctx.font = '900 64px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('H', 128, 75);

  // White stop name box
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(14, 144, 228, 76);
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText(stopName.slice(0, 16), 128, 174);
  ctx.fillStyle = '#475569';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillText('Münster-Kinderhaus', 128, 202);

  // Digital DFI departure display at bottom
  ctx.fillStyle = '#090d16';
  ctx.fillRect(14, 232, 228, 72);
  ctx.fillStyle = '#fb923c';
  ctx.font = '800 22px ui-monospace, monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`${lineNum}  Hbf        sofort`, 24, 258);
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(`33 Ring       4 min`, 24, 286);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

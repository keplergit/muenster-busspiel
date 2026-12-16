import { BUS_TYPES } from './routes.js';
import {
  STOP_DISTANCE_M,
  WAIT_PASSENGER_SPECS,
  getCurrentRoute,
  getWaitingCountForKey,
  isNearStop,
  state
} from './state.js';
import { drawBus2D, roundRect } from './bus2dDraw.js';
import { getRealTrack, sampleRealTrack } from './realTrack.js';
import { trafficVehicles } from './traffic.js';
import { drawTrafficTopDown2D, drawTrafficVehicle2D } from './traffic2d.js';

const PX_PER_METER = 6.2;

function drawPerson2D(ctx, x, footY, opts) {
  const phase = opts.phase || 0;
  const walk = opts.walking ? Math.sin(phase) : 0;
  const walkCos = opts.walking ? Math.cos(phase) : 0;
  const bob = opts.walking ? Math.abs(walkCos) * 2.4 : 0;
  const wave = opts.waving ? Math.sin((opts.tick || 0) * 0.18) * 0.65 : 0;
  const dir = opts.dir || 1;
  const scale = opts.scale || 1;

  ctx.save();
  ctx.translate(x, footY - bob);
  ctx.scale(scale * dir, scale);

  // Ground shadow under feet
  ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 1 + bob * 0.4, 7.5, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();

  const drawLeg = (swing, isFront) => {
    const hipY = -15;
    const thighLen = 7.5;
    const shinLen = 7.5;
    const thighAngle = swing * 0.52;
    const kneeBend = opts.walking ? Math.max(0, -swing * 0.55 + 0.18) : 0.04;
    const kneeX = Math.sin(thighAngle) * thighLen;
    const kneeY = hipY + Math.cos(thighAngle) * thighLen;
    const shinAngle = thighAngle - kneeBend;
    const footX = kneeX + Math.sin(shinAngle) * shinLen;
    const footYLocal = kneeY + Math.cos(shinAngle) * shinLen;

    ctx.strokeStyle = isFront ? '#1e293b' : '#334155';
    ctx.lineWidth = 3.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(0, hipY);
    ctx.lineTo(kneeX, kneeY);
    ctx.lineTo(footX, footYLocal);
    ctx.stroke();

    // Shoe
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(footX + 1.8, footYLocal, 3.2, 1.7, 0, 0, Math.PI * 2);
    ctx.fill();
  };

  // Back arm
  ctx.strokeStyle = opts.color || '#2563eb';
  ctx.lineWidth = 2.9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -27);
  ctx.lineTo(walk * 5.5, -18.5);
  ctx.stroke();

  // Back leg
  drawLeg(-walk, false);

  // Small backpack on back
  ctx.fillStyle = '#475569';
  roundRect(ctx, -8.5, -28, 4.5, 11, 2);
  ctx.fill();

  // Front leg
  drawLeg(walk, true);

  // Jacket / torso with collar
  ctx.fillStyle = opts.color || '#2563eb';
  roundRect(ctx, -5.8, -30, 11.6, 16.5, 4.5);
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(1, -29.5, 3, 0, Math.PI);
  ctx.fill();

  // Front arm (with elbow & little hand)
  const shoulderY = -27.5;
  ctx.strokeStyle = opts.color || '#2563eb';
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.moveTo(1, shoulderY);
  let handX = 1 - walk * 6.5;
  let handY = -18;
  if (opts.waving) {
    handX = 9.5;
    handY = -36 + wave * 5;
    ctx.lineTo(6.5, -29);
    ctx.lineTo(handX, handY);
  } else {
    const elbowX = 1 - walk * 3;
    const elbowY = -22.5;
    ctx.lineTo(elbowX, elbowY);
    ctx.lineTo(handX, handY);
  }
  ctx.stroke();
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(handX, handY, 2.0, 0, Math.PI * 2);
  ctx.fill();

  // Neck + Head
  ctx.fillStyle = '#fcd34d';
  ctx.fillRect(-1.8, -32.5, 3.6, 3.2);
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(0.5, -36.5, 5.6, 0, Math.PI * 2);
  ctx.fill();

  // Friendly eye & smile
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(3.2, -37.2, 0.95, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#9a3412';
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.arc(2.8, -35.2, 1.8, 0.15, Math.PI * 0.78);
  ctx.stroke();

  // Hair / Beanie
  ctx.fillStyle = opts.hair || '#451a03';
  ctx.beginPath();
  ctx.arc(0.2, -37.8, 5.9, Math.PI * 0.92, Math.PI * 2.08);
  ctx.fill();

  ctx.restore();
}

function drawCyclist2D(ctx, x, roadY, tick) {
  const pedalAngle = tick * 0.22;
  const bob = Math.sin(pedalAngle * 2) * 1.1;

  ctx.save();
  ctx.translate(x, roadY);

  // Wheels with rotating spokes (riding right-to-left)
  [0, 28].forEach((wx) => {
    ctx.save();
    ctx.translate(wx, -8.5);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.rotate(-pedalAngle);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * -7.5, Math.sin(a) * -7.5);
      ctx.lineTo(Math.cos(a) * 7.5, Math.sin(a) * 7.5);
      ctx.stroke();
    }
    ctx.restore();
  });

  // Frame (Münster city bike)
  ctx.strokeStyle = '#0284c7';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, -8.5);
  ctx.lineTo(13, -10);
  ctx.lineTo(20, -21);
  ctx.lineTo(6, -21);
  ctx.closePath();
  ctx.moveTo(0, -8.5);
  ctx.lineTo(5, -24); // fork & handlebar stem
  ctx.lineTo(8, -26);
  ctx.moveTo(28, -8.5);
  ctx.lineTo(20, -21);
  ctx.stroke();

  // Rear basket
  ctx.fillStyle = '#92400e';
  roundRect(ctx, 22, -23, 9, 6, 1.5);
  ctx.fill();

  // Animated pedaling legs (riding right-to-left => counter-clockwise = -pedalAngle!)
  const a = -pedalAngle;
  const px = 13 + Math.cos(a) * 4.5;
  const py = -10 + Math.sin(a) * 4.5;
  const kneeX = 13.5 + Math.cos(a + 0.75) * 3.5;
  const kneeY = -18 + Math.sin(a) * 2.4;
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(19, -22 + bob);
  ctx.lineTo(kneeX, kneeY);
  ctx.lineTo(px, py);
  ctx.stroke();

  // Rider torso + arm to handlebar
  ctx.fillStyle = '#f97316';
  roundRect(ctx, 13, -34 + bob, 9, 13, 3.5);
  ctx.fill();
  ctx.strokeStyle = '#f97316';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(15, -31 + bob);
  ctx.lineTo(7, -25);
  ctx.stroke();

  // Head + red bike helmet
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(16, -38.5 + bob, 4.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(16, -39.5 + bob, 5.4, Math.PI * 0.95, Math.PI * 2.05);
  ctx.fill();

  ctx.restore();
}

export class Renderer2D {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    // 3-layer natural rainfall (varied speed, length, alpha so it never pulses in waves!)
    this.raindrops = Array.from({ length: 130 }, (_, i) => {
      const layer = i % 3; // 0 = far, 1 = mid, 2 = near
      return {
        x: Math.random() * 1600,
        y: Math.random() * 700,
        speed: 6.5 + layer * 3.6 + Math.random() * 2.2,
        len: 7 + layer * 4.5 + Math.random() * 3,
        alpha: 0.28 + layer * 0.22,
        wind: 1.4 + layer * 0.6
      };
    });
    this.splashes = [];
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(rect.width * dpr);
      this.canvas.height = Math.round(rect.height * dpr);
    }
  }

  render() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = this.canvas.width / dpr;
    const h = this.canvas.height / dpr;
    if (w <= 0 || h <= 0) return;

    const ctx = this.ctx;
    if (state.trackMode === 'real') {
      this._renderRealTopDown(ctx, w, h, dpr);
      return;
    }

    ctx.save();
    // 10% closer zoom anchored at bottom-left
    const zoom = 1.1;
    ctx.scale(dpr, dpr);
    ctx.translate(0, h);
    ctx.scale(zoom, zoom);
    ctx.translate(0, -h);

    const viewW = w / zoom;
    const viewH = h / zoom;
    const topY = h - viewH;

    // Sky Gradient
    const skyGrad = ctx.createLinearGradient(0, topY, 0, h);
    if (state.night) {
      skyGrad.addColorStop(0, '#090f24');
      skyGrad.addColorStop(1, '#1e293b');
    } else if (state.rain) {
      skyGrad.addColorStop(0, '#475569');
      skyGrad.addColorStop(1, '#94a3b8');
    } else {
      skyGrad.addColorStop(0, '#2563eb');
      skyGrad.addColorStop(0.55, '#60a5fa');
      skyGrad.addColorStop(1, '#dbeafe');
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, topY - 10, viewW + 20, viewH + 20);

    if (state.night) {
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.arc(viewW - 76, topY + 58, 22, 0, Math.PI * 2);
      ctx.fill();
    } else if (!state.rain) {
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(viewW - 76, topY + 58, 26, 0, Math.PI * 2);
      ctx.fill();
    }

    const ta = state.turnaround;
    const isRev = ta.reversed;
    const travelSign = isRev ? -1 : 1; // +1 = left->right (outbound), -1 = right->left (return!)
    const worldPx = state.distanceM * PX_PER_METER * travelSign;
    const roadTop = h - 84;

    // Clouds
    const cloudOff = -((worldPx * 0.08 + state.tick * 0.25) % 340);
    ctx.fillStyle = state.night
      ? 'rgba(148,163,184,0.18)'
      : state.rain
        ? 'rgba(203,213,225,0.5)'
        : 'rgba(255,255,255,0.85)';
    for (let cx = cloudOff - 340; cx < viewW + 340; cx += 340) {
      ctx.beginPath();
      ctx.arc(cx + 80, topY + 62, 22, 0, Math.PI * 2);
      ctx.arc(cx + 105, topY + 56, 28, 0, Math.PI * 2);
      ctx.arc(cx + 132, topY + 64, 20, 0, Math.PI * 2);
      ctx.fill();
    }

    // Far parallax treeline & Kinderhaus church spire
    const farOff = -(worldPx * 0.2) % 480;
    ctx.fillStyle = state.night ? '#13243b' : '#6ea88b';
    for (let fx = farOff - 480; fx < viewW + 480; fx += 480) {
      ctx.beginPath();
      ctx.arc(fx + 90, roadTop - 42, 48, Math.PI, 0);
      ctx.arc(fx + 170, roadTop - 42, 58, Math.PI, 0);
      ctx.arc(fx + 260, roadTop - 42, 44, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(fx + 350, roadTop - 115, 22, 74);
      ctx.beginPath();
      ctx.moveTo(fx + 346, roadTop - 115);
      ctx.lineTo(fx + 361, roadTop - 165);
      ctx.lineTo(fx + 376, roadTop - 115);
      ctx.closePath();
      ctx.fill();
    }

    // Mid parallax houses & trees
    const bgOffset = -(worldPx * 0.48) % 320;
    for (let hx = bgOffset - 320; hx < viewW + 320; hx += 320) {
      ctx.fillStyle = state.night ? '#6b2c1a' : '#a64b2a';
      ctx.fillRect(hx + 16, roadTop - 122, 102, 90);
      ctx.fillStyle = state.night ? '#3d190f' : '#7c2d12';
      ctx.beginPath();
      ctx.moveTo(hx + 6, roadTop - 122);
      ctx.lineTo(hx + 67, roadTop - 164);
      ctx.lineTo(hx + 128, roadTop - 122);
      ctx.closePath();
      ctx.fill();

      for (const wy of [roadTop - 106, roadTop - 70]) {
        for (const wx of [hx + 30, hx + 82]) {
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(wx - 2, wy - 2, 22, 24);
          ctx.fillStyle = state.night ? '#fde047' : '#bae6fd';
          ctx.fillRect(wx, wy, 18, 20);
        }
      }

      ctx.fillStyle = state.night ? '#475569' : '#f1ece1';
      ctx.fillRect(hx + 144, roadTop - 102, 82, 70);
      ctx.fillStyle = state.night ? '#1e293b' : '#475569';
      ctx.fillRect(hx + 138, roadTop - 110, 94, 12);
      ctx.fillStyle = state.night ? '#fef08a' : '#93c5fd';
      ctx.fillRect(hx + 158, roadTop - 86, 20, 22);
      ctx.fillRect(hx + 194, roadTop - 86, 20, 22);

      ctx.fillStyle = state.night ? '#14532d' : '#166534';
      roundRect(ctx, hx + 14, roadTop - 44, 108, 14, 6);
      ctx.fill();

      ctx.fillStyle = '#6b4226';
      ctx.fillRect(hx + 258, roadTop - 74, 14, 44);
      ctx.fillStyle = state.night ? '#14532d' : '#15803d';
      ctx.beginPath();
      ctx.arc(hx + 265, roadTop - 92, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = state.night ? '#166534' : '#22c55e';
      ctx.beginPath();
      ctx.arc(hx + 250, roadTop - 86, 22, 0, Math.PI * 2);
      ctx.arc(hx + 282, roadTop - 84, 21, 0, Math.PI * 2);
      ctx.fill();
    }

    // Grass, sidewalk, Münster red bike lane, asphalt road
    ctx.fillStyle = state.night ? '#14532d' : '#4ca65c';
    ctx.fillRect(0, roadTop - 34, viewW + 20, 10);
    ctx.fillStyle = state.night ? '#64748b' : '#cbd5e1';
    ctx.fillRect(0, roadTop - 24, viewW + 20, 12);
    ctx.fillStyle = state.night ? '#6e2c26' : '#b94a3e';
    ctx.fillRect(0, roadTop - 12, viewW + 20, 12);
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, roadTop, viewW + 20, h - roadTop + 10);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, roadTop + 2, viewW + 20, 2);

    ctx.fillStyle = '#f8fafc';
    const dashOff = -(worldPx % 78);
    for (let dx = dashOff - 78; dx < viewW + 78; dx += 78) {
      ctx.fillRect(dx, roadTop + 36, 36, 5);
    }

    // Street lamps
    const lampOff = -(worldPx % 260);
    for (let lx = lampOff - 260; lx < viewW + 260; lx += 260) {
      ctx.fillStyle = '#334155';
      ctx.fillRect(lx, roadTop - 138, 5, 118);
      ctx.fillRect(lx, roadTop - 138, 22, 4);
      ctx.fillStyle = state.night ? '#fef08a' : '#cbd5e1';
      ctx.fillRect(lx + 14, roadTop - 135, 10, 4);
      if (state.night) {
        const lg = ctx.createRadialGradient(lx + 19, roadTop - 130, 4, lx + 19, roadTop - 70, 85);
        lg.addColorStop(0, 'rgba(254, 240, 138, 0.42)');
        lg.addColorStop(1, 'rgba(254, 240, 138, 0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(lx + 19, roadTop - 85, 85, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Modern Münster Bus Stops + animated waiting passengers
    const route = getCurrentRoute();
    const spacingPx = STOP_DISTANCE_M * PX_PER_METER;
    const busScale = Math.min(1.22, Math.max(0.88, viewW / 720));
    const busInfo = BUS_TYPES[state.busType] || BUS_TYPES.ebus;
    const busPixelW = (busInfo.isGelenk ? 290 : 200) * busScale;

    // Smoothly position bus on left (outbound) or right (return journey driving right-to-left!)
    const leftBusX = Math.min(130, viewW * 0.14);
    const rightBusX = Math.max(leftBusX, viewW - busPixelW - Math.min(130, viewW * 0.14));
    let busScreenX = isRev ? rightBusX : leftBusX;
    if (ta.active && ta.phase === 'turn') {
      const p = Math.min(1, ta.timer / 3.4);
      busScreenX = isRev
        ? rightBusX + (leftBusX - rightBusX) * p
        : leftBusX + (rightBusX - leftBusX) * p;
    }

    const doorOffsetLocal = (busInfo.isGelenk ? 227 : 135) * busScale;
    const doorScreenX = isRev ? busScreenX + (busPixelW - doorOffsetLocal) : busScreenX + doorOffsetLocal;

    const absWorldPx = state.distanceM * PX_PER_METER;
    const firstStopIdx = Math.floor((absWorldPx - 320) / spacingPx);
    const nearStopNow = isNearStop();

    for (let s = firstStopIdx; s <= firstStopIdx + 3; s++) {
      const stopWorldPx = s * spacingPx;
      const relPx = stopWorldPx - absWorldPx;
      // Outbound: stops approach from right (+relPx). Return: stops approach from left (-relPx)!
      const sx = isRev ? doorScreenX - relPx : doorScreenX + relPx;
      if (sx < -180 || sx > viewW + 180) continue;

      const rawIdx = ((s % route.stops.length) + route.stops.length) % route.stops.length;
      const stopName = route.stops[isRev ? route.stops.length - 1 - rawIdx : rawIdx];

      // Subtle green curb highlight when bus is nicely aligned with stop
      if (nearStopNow && Math.abs(sx - doorScreenX) < 130) {
        ctx.fillStyle = 'rgba(34, 197, 94, 0.45)';
        ctx.fillRect(sx - 74, roadTop - 14, 136, 5);
      }

      // Glass shelter
      ctx.fillStyle = 'rgba(186, 230, 253, 0.42)';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2.5;
      ctx.fillRect(sx - 68, roadTop - 80, 92, 60);
      ctx.strokeRect(sx - 68, roadTop - 80, 92, 60);

      // Anthracite roof + green roof
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(sx - 74, roadTop - 88, 104, 9);
      ctx.fillStyle = '#22c55e';
      roundRect(ctx, sx - 70, roadTop - 94, 96, 7, 3);
      ctx.fill();

      ctx.fillStyle = '#b45309';
      ctx.fillRect(sx - 56, roadTop - 36, 48, 5);

      // DFI Stele + Yellow H sign
      ctx.fillStyle = '#005ca9';
      roundRect(ctx, sx + 34, roadTop - 104, 24, 84, 4);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(sx + 46, roadTop - 88, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#15803d';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#15803d';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.fillText('H', sx + 41.5, roadTop - 84);

      ctx.fillStyle = '#090d16';
      ctx.fillRect(sx + 37, roadTop - 70, 18, 14);
      ctx.fillStyle = '#fb923c';
      ctx.font = 'bold 7px monospace';
      ctx.fillText(route.num, sx + 39, roadTop - 61);

      ctx.fillStyle = '#ffffff';
      roundRect(ctx, sx - 74, roadTop - 118, 146, 22, 5);
      ctx.fill();
      ctx.strokeStyle = '#005ca9';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.font = '800 11px system-ui, sans-serif';
      ctx.fillText(stopName.slice(0, 21), sx - 66, roadTop - 103);

      // Animated waiting passengers (only those who haven't boarded yet!)
      const busClose = Math.abs(sx - doorScreenX) < 180;
      const stopKey = `straight_${route.id}_${s}_${isRev}`;
      const remaining = getWaitingCountForKey(stopKey);
      const waitDxs = [-44, -22, 0];
      for (let idx = 0; idx < remaining; idx++) {
        const p = WAIT_PASSENGER_SPECS[idx];
        drawPerson2D(ctx, sx + waitDxs[idx], roadTop - 18, {
          color: p.color,
          hair: p.hair,
          walking: false,
          waving: busClose && idx === 0,
          tick: state.tick + idx * 14
        });
      }
    }

    // Animated Münster Cyclist (Leeze!) riding on the red bike path
    const bikeX = viewW - ((worldPx * 0.65 + state.tick * 1.75) % (viewW + 320)) + 150;
    drawCyclist2D(ctx, bikeX, roadTop - 2, state.tick);

    // Oncoming 2D Traffic (Cars, Trucks, Buses, Garbage Truck, Fire/Ambulance/Police!) on opposite lane behind player bus
    trafficVehicles.forEach((v) => {
      const vx = isRev
        ? busScreenX - v.relDistM * PX_PER_METER
        : busScreenX + busPixelW + v.relDistM * PX_PER_METER;
      if (vx < -220 || vx > viewW + 220) return;
      drawTrafficVehicle2D(ctx, vx, roadTop + 16, 0.88, v, state.tick, state.night, isRev);
    });

    // Player Stadtwerke Münster Bus (actually turns 180° and drives RIGHT-TO-LEFT on return!)
    ctx.save();
    const busCenterX = busScreenX + busPixelW / 2;
    let flipScaleX = isRev ? -1 : 1;
    let arcY = 0;

    if (ta.active && ta.phase === 'turn') {
      const p = Math.min(1, ta.timer / 3.4);
      arcY = Math.sin(p * Math.PI) * -14;
      // Smooth 180° flip from +1 -> -1 (outbound to return) or -1 -> +1 (return to outbound)!
      const rawFlip = (isRev ? -1 : 1) * Math.cos(p * Math.PI);
      flipScaleX = Math.abs(rawFlip) < 0.14 ? 0.14 * Math.sign(rawFlip || 1) : rawFlip;
    }

    const facingLeftNow = flipScaleX < 0;
    ctx.translate(busCenterX, roadTop - 55 * busScale + arcY);
    ctx.scale(flipScaleX, 1);
    ctx.translate(-busCenterX, -(roadTop - 55 * busScale));

    const endStopText = isRev ? route.stops[0] : route.shortDest;

    drawBus2D(ctx, busScreenX, roadTop - 55 * busScale, busScale, {
      busType: state.busType,
      lineNum: route.num,
      destText: endStopText,
      facingLeft: facingLeftNow,
      doorAnim: state.doorAnim,
      light: state.light,
      night: state.night,
      blinker: state.blinker || (ta.active && ta.phase === 'turn'),
      braking: state.brake,
      rain: state.rain,
      wiperAngle: state.wiperAngle,
      honkFlash: state.honkFlash,
      passengers: state.passengers,
      wheelAngle: absWorldPx * 0.04,
      tick: state.tick
    });
    ctx.restore();

    // 2D End-of-line Driver Break Scene (WC cabin / Cocoa table + walking driver!)
    if (ta.active && ta.phase !== 'turn') {
      const cabinX = doorScreenX + 105;
      // Cute blue WC cabin
      ctx.fillStyle = '#0284c7';
      roundRect(ctx, cabinX, roadTop - 56, 36, 52, 4);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(cabinX - 3, roadTop - 60, 42, 6);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(cabinX + 7, roadTop - 48, 22, 44);
      ctx.fillStyle = '#005ca9';
      ctx.font = '900 10px system-ui, sans-serif';
      ctx.fillText('WC', cabinX + 10, roadTop - 32);

      const targetX = ta.breakKind === 'pee' ? cabinX + 18 : cabinX - 24;
      if (ta.phase === 'out') {
        const p = Math.min(1, ta.timer / 2.2);
        const dx = doorScreenX + (targetX - doorScreenX) * p;
        drawPerson2D(ctx, dx, roadTop + 20, {
          color: '#005ca9',
          hair: '#1e3a8a',
          walking: true,
          phase: p * 18,
          dir: 1,
          scale: 1.08
        });
      } else if (ta.phase === 'break') {
        if (ta.breakKind === 'pee') {
          // Driver inside WC cabin with cute speech bubble!
          ctx.fillStyle = '#ffffff';
          roundRect(ctx, cabinX - 8, roadTop - 84, 52, 20, 8);
          ctx.fill();
          ctx.fillStyle = '#0f172a';
          ctx.font = '800 11px system-ui, sans-serif';
          ctx.fillText('🚽 Pssst!', cabinX - 3, roadTop - 70);
        } else {
          // Driver drinking warm cocoa outside!
          drawPerson2D(ctx, targetX, roadTop + 20, {
            color: '#005ca9',
            hair: '#1e3a8a',
            walking: false,
            waving: true,
            tick: state.tick,
            dir: -1,
            scale: 1.08
          });
          ctx.fillStyle = '#ffffff';
          roundRect(ctx, targetX - 30, roadTop - 44, 62, 20, 8);
          ctx.fill();
          ctx.fillStyle = '#0f172a';
          ctx.font = '800 11px system-ui, sans-serif';
          ctx.fillText('☕ Lecker!', targetX - 24, roadTop - 30);
        }
      } else if (ta.phase === 'return') {
        const p = Math.min(1, ta.timer / 2.2);
        const dx = targetX + (doorScreenX - targetX) * p;
        drawPerson2D(ctx, dx, roadTop + 20, {
          color: '#005ca9',
          hair: '#1e3a8a',
          walking: true,
          phase: p * 18,
          dir: -1,
          scale: 1.08
        });
      }
    }

    // Animated Boarding & Alighting Passengers clearly visible IN FRONT OF THE BUS!
    state.doorActors.forEach((actor) => {
      const p = actor.progress; // 0..1
      if (actor.kind === 'board') {
        // Walk from in front of bus / stop right up to the open bus door, then step up inside
        const startX = doorScreenX + 86 + actor.offset * 34;
        const walkPhaseEnd = 0.78;
        const tWalk = Math.min(1, p / walkPhaseEnd);
        const tStep = Math.max(0, (p - walkPhaseEnd) / (1 - walkPhaseEnd));
        const px = startX + (doorScreenX - startX) * tWalk;
        const py = roadTop + 26 - tStep * 14; // Clearly in foreground, stepping up into open door!
        ctx.save();
        ctx.globalAlpha = tStep > 0.35 ? Math.max(0, (1 - tStep) / 0.65) : 1;
        drawPerson2D(ctx, px, py, {
          color: actor.color,
          hair: actor.hair,
          walking: true,
          phase: p * 20,
          dir: -1,
          scale: 1.08
        });
        ctx.restore();
      } else {
        // Alight: step out of open door down in front of bus, then walk away along bus
        const tStep = Math.min(1, p / 0.22);
        const tWalk = Math.max(0, (p - 0.22) / 0.78);
        const endX = doorScreenX - 96 + actor.offset * 36;
        const px = doorScreenX + (endX - doorScreenX) * tWalk;
        const py = roadTop + 12 + tStep * 15;
        ctx.save();
        ctx.globalAlpha = tStep < 0.8 ? tStep / 0.8 : p > 0.86 ? (1 - p) / 0.14 : 1;
        drawPerson2D(ctx, px, py, {
          color: actor.color,
          hair: actor.hair,
          walking: true,
          phase: p * 20,
          dir: -1,
          scale: 1.08
        });
        ctx.restore();
      }
    });

    // Natural multi-layer 2D Rain + Road Splashes (no synchronized wave intervals!)
    if (state.rain) {
      ctx.lineWidth = 1.4;
      this.raindrops.forEach((d) => {
        d.y += d.speed;
        d.x -= d.wind;

        if (d.y > roadTop + 26 + (d.len % 24)) {
          // Small rain splash on road
          if (this.splashes.length < 28 && Math.random() < 0.25) {
            this.splashes.push({ x: d.x, y: d.y, life: 1 });
          }
          // Randomized respawn height above viewport so drops never sync up!
          d.y = topY - 10 - Math.random() * 140;
          d.x = Math.random() * (viewW + 140);
        }
        if (d.x < -30) d.x = viewW + 40;

        ctx.strokeStyle = `rgba(224, 242, 254, ${d.alpha})`;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - d.wind * 1.4, d.y + d.len);
        ctx.stroke();
      });

      // Render subtle splashes
      for (let i = this.splashes.length - 1; i >= 0; i--) {
        const sp = this.splashes[i];
        sp.life -= 0.12;
        if (sp.life <= 0) {
          this.splashes.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = `rgba(224, 242, 254, ${sp.life * 0.55})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(sp.x, sp.y, (1.2 - sp.life) * 6, (1.2 - sp.life) * 2, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  /**
   * 2D Top-Down "Spielteppich" view following the real curved Münster route (50% closer + rich details!)
   */
  _renderRealTopDown(ctx, w, h, dpr) {
    const route = getCurrentRoute();
    const track = getRealTrack(route.id);
    const pose = sampleRealTrack(track, state.distanceM, state.turnaround.reversed);
    const busInfo = BUS_TYPES[state.busType] || BUS_TYPES.ebus;
    const scale = 5.7; // 50% closer zoom than 3.8!

    ctx.save();
    ctx.scale(dpr, dpr);

    // Rich Münster meadow background with subtle lawn stripes
    ctx.fillStyle = state.night ? '#143322' : '#4ca65c';
    ctx.fillRect(0, 0, w, h);

    // Camera centered on bus
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.scale(scale, scale);
    ctx.translate(-pose.x, -pose.z);

    const tracePath = () => {
      ctx.beginPath();
      track.samples.forEach((s, i) => {
        if (i === 0) ctx.moveTo(s.x, s.z);
        else ctx.lineTo(s.x, s.z);
      });
      ctx.closePath();
    };

    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Sidewalks
    tracePath();
    ctx.strokeStyle = state.night ? '#475569' : '#cbd5e1';
    ctx.lineWidth = 19.6;
    ctx.stroke();

    // Münster iconic RED bike paths
    tracePath();
    ctx.strokeStyle = state.night ? '#6e2c26' : '#b94a3e';
    ctx.lineWidth = 15.2;
    ctx.stroke();

    // White curb border
    tracePath();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 11.8;
    ctx.stroke();

    // Asphalt road
    tracePath();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 11.0;
    ctx.stroke();

    // Dashed center line
    tracePath();
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 0.42;
    ctx.setLineDash([2.8, 3.2]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Detailed roadside gardens, layered trees, pitched-roof Münster houses & parked cars!
    for (let i = 0; i < track.samples.length; i += 4) {
      const s = track.samples[i];
      const side = i % 8 === 0 ? -1 : 1;

      // Multi-layered tree canopy with shadow
      const tx = s.x + s.rx * side * 12.2;
      const tz = s.z + s.rz * side * 12.2;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.beginPath();
      ctx.arc(tx + 0.5, tz + 0.5, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = state.night ? '#14532d' : '#15803d';
      ctx.beginPath();
      ctx.arc(tx, tz, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = state.night ? '#166534' : '#22c55e';
      ctx.beginPath();
      ctx.arc(tx - 0.6, tz - 0.5, 1.35, 0, Math.PI * 2);
      ctx.fill();

      // Detailed Münster house with pitched roof ridge, garden & flower bed
      if (i % 12 === 0) {
        const hx = s.x - s.rx * side * 16.8;
        const hz = s.z - s.rz * side * 16.8;
        ctx.save();
        ctx.translate(hx, hz);
        ctx.rotate(Math.atan2(s.tz, s.tx));

        // Garden lawn patch
        ctx.fillStyle = state.night ? '#16422b' : '#65c466';
        roundRect(ctx, -5.6, -5.2, 11.2, 10.4, 1.2);
        ctx.fill();

        // House shadow
        ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
        ctx.fillRect(-3.8, -3.2, 8.6, 7.6);

        // Two-tone pitched saddle roof (top-down!)
        const isDarkRoof = i % 24 === 0;
        ctx.fillStyle = isDarkRoof ? '#475569' : '#b45309';
        ctx.fillRect(-4.2, -3.6, 8.4, 3.6);
        ctx.fillStyle = isDarkRoof ? '#334155' : '#9a3412';
        ctx.fillRect(-4.2, 0, 8.4, 3.6);
        // Roof ridge line + chimney
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 0.28;
        ctx.beginPath();
        ctx.moveTo(-4.2, 0);
        ctx.lineTo(4.2, 0);
        ctx.stroke();
        ctx.fillStyle = '#7c2d12';
        ctx.fillRect(1.5, -1.6, 1.1, 1.1);

        // Little flowers in front garden
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath();
        ctx.arc(-2.5, 4.3, 0.45, 0, Math.PI * 2);
        ctx.arc(0, 4.4, 0.45, 0, Math.PI * 2);
        ctx.fillStyle = '#facc15';
        ctx.arc(2.2, 4.3, 0.45, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }
    }

    // Animated Münster cyclists riding along the curved red bike path!
    for (let ci = 0; ci < 3; ci++) {
      const cDist = (state.tick * 0.28 + ci * (track.totalLength / 3)) % track.totalLength;
      const cp = sampleRealTrack(track, cDist, ci % 2 === 1);
      const cx = cp.x + cp.rx * 6.6;
      const cz = cp.z + cp.rz * 6.6;
      ctx.save();
      ctx.translate(cx, cz);
      ctx.rotate(Math.atan2(cp.tz, cp.tx));
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(-1.1, -0.18, 2.2, 0.36);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0.4, -0.65, 0.22, 1.3); // Handlebar!
      ctx.fillStyle = ci === 0 ? '#f97316' : '#8b5cf6';
      ctx.beginPath();
      ctx.arc(-0.1, 0, 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(0.15, 0, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Real Münster stops + Zebra Crosswalks + Detailed Landmarks
    const lmLabels = {
      church: '⛪ Kirche St. Josef',
      hbf: '🚆 Hauptbahnhof MS',
      idenbrock: '🏬 Idenbrockplatz',
      school: '🏫 Schulzentrum',
      charger: '⚡ E-Ladestation',
      bakery: '🥐 Bäckerei',
      station: '🚉 Bahnhof',
      park: '🌳 Stadtpark'
    };

    track.stops.forEach((st, stIdx) => {
      const sp = sampleRealTrack(track, st.dist, false);
      const sx = sp.x + sp.rx * 8.6;
      const sz = sp.z + sp.rz * 8.6;

      // Zebra crosswalk just ahead of stop
      ctx.save();
      ctx.translate(sp.x + sp.tx * 7.5, sp.z + sp.tz * 7.5);
      ctx.rotate(Math.atan2(sp.tz, sp.tx));
      ctx.fillStyle = 'rgba(248, 250, 252, 0.9)';
      for (let zy = -4.2; zy <= 4.2; zy += 1.4) {
        ctx.fillRect(-1.2, zy - 0.35, 2.4, 0.7);
      }
      ctx.restore();

      // Modern Münster green-roof shelter
      ctx.save();
      ctx.translate(sx, sz);
      ctx.rotate(Math.atan2(sp.tz, sp.tx));
      ctx.fillStyle = '#1e293b';
      roundRect(ctx, -2.7, -1.2, 5.4, 2.4, 0.3);
      ctx.fill();
      ctx.fillStyle = '#22c55e';
      roundRect(ctx, -2.3, -0.85, 4.6, 1.7, 0.25);
      ctx.fill();
      ctx.restore();

      // Yellow H stop circle
      const hxPos = sp.x + sp.rx * 6.5 - sp.tx * 2.5;
      const hzPos = sp.z + sp.rz * 6.5 - sp.tz * 2.5;
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#15803d';
      ctx.lineWidth = 0.4;
      ctx.beginPath();
      ctx.arc(hxPos, hzPos, 1.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#15803d';
      ctx.font = '900 1.5px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('H', hxPos, hzPos + 0.55);

      // Waiting passengers at stop (disappear as they board the bus!)
      const realKey = `real_${route.id}_${stIdx}_${state.turnaround.lastCompletedLap}`;
      const remTop = getWaitingCountForKey(realKey);
      const offsetsTop = [-1.4, 0, 1.4];
      for (let wi = 0; wi < remTop; wi++) {
        const p = WAIT_PASSENGER_SPECS[wi];
        const wx = sp.x + sp.rx * 7.6 + sp.tx * offsetsTop[wi];
        const wz = sp.z + sp.rz * 7.6 + sp.tz * offsetsTop[wi];
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(wx, wz, 0.55, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fde68a';
        ctx.beginPath();
        ctx.arc(wx, wz, 0.3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Detailed Landmark building from above
      const lmx = sp.x + sp.rx * 17.5;
      const lmz = sp.z + sp.rz * 17.5;
      ctx.save();
      ctx.translate(lmx, lmz);
      ctx.rotate(Math.atan2(sp.tz, sp.tx));
      if (st.landmark === 'church') {
        ctx.fillStyle = '#9a3412';
        ctx.fillRect(-5.5, -3.5, 11, 7);
        ctx.fillStyle = '#334155';
        ctx.fillRect(-4.8, -1.8, 3.6, 3.6); // Tower spire roof
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 0.35;
        ctx.beginPath();
        ctx.moveTo(-3.0, -1.1); ctx.lineTo(-3.0, 1.1);
        ctx.moveTo(-4.1, 0); ctx.lineTo(-1.9, 0);
        ctx.stroke();
      } else if (st.landmark === 'hbf') {
        ctx.fillStyle = '#005ca9';
        roundRect(ctx, -7, -4.5, 14, 9, 0.8);
        ctx.fill();
        ctx.fillStyle = '#bae6fd';
        ctx.fillRect(-5.5, -3, 11, 6);
      } else if (st.landmark === 'school') {
        ctx.fillStyle = '#9a3412';
        ctx.fillRect(-6.5, -3.5, 13, 7);
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(-5.5, 4.2, 11, 4.2); // Sports pitch!
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 0.25;
        ctx.strokeRect(-5.0, 4.6, 10, 3.4);
      } else {
        ctx.fillStyle = st.landmark === 'idenbrock' ? '#005ca9' : '#b45309';
        roundRect(ctx, -5, -3.5, 10, 7, 0.5);
        ctx.fill();
      }
      ctx.restore();

      // Readable stop & landmark tags
      ctx.fillStyle = 'rgba(255,255,255,0.94)';
      roundRect(ctx, sx - 9.5, sz - 4.4, 19, 3.0, 0.8);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.font = '800 1.8px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(st.name.slice(0, 18), sx, sz - 2.3);
      if (lmLabels[st.landmark]) {
        ctx.fillStyle = '#fef08a';
        ctx.font = '800 1.6px system-ui, sans-serif';
        ctx.fillText(lmLabels[st.landmark], lmx, lmz + 5.8);
      }
      ctx.textAlign = 'left';
    });

    // Oncoming 2D Traffic riding on the opposite lane along the real curves!
    trafficVehicles.forEach((v) => {
      const vp = sampleRealTrack(track, state.distanceM + v.relDistM, state.turnaround.reversed);
      // Opposite lane is -2.6 on our right normal, heading opposite to our tangent!
      const vx = vp.x - vp.rx * 2.6;
      const vz = vp.z - vp.rz * 2.6;
      const heading = Math.atan2(-vp.tz, -vp.tx);
      drawTrafficTopDown2D(ctx, vx, vz, heading, v, state.tick);
    });

    // Detailed Top-down Stadtwerke Münster Bus following the exact curve!
    const busHeading = Math.atan2(pose.tz, pose.tx);
    const busX = pose.x + pose.rx * 2.2;
    const busZ = pose.z + pose.rz * 2.2;
    const busLen = busInfo.isGelenk ? 13.8 : 9.6;

    ctx.save();
    ctx.translate(busX, busZ);
    const turnSpin = state.turnaround.active && state.turnaround.phase === 'turn'
      ? (Math.min(1, state.turnaround.timer / 3.4) * Math.PI * 2)
      : 0;
    ctx.rotate(busHeading + turnSpin);

    // Headlight beam
    if (state.light || state.night) {
      const grad = ctx.createLinearGradient(busLen / 2, 0, busLen / 2 + 18, 0);
      grad.addColorStop(0, 'rgba(254, 249, 195, 0.78)');
      grad.addColorStop(1, 'rgba(254, 249, 195, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(busLen / 2, -1.2);
      ctx.lineTo(busLen / 2 + 18, -5.5);
      ctx.lineTo(busLen / 2 + 18, 5.5);
      ctx.lineTo(busLen / 2, 1.2);
      ctx.closePath();
      ctx.fill();
    }

    // Shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    roundRect(ctx, -busLen / 2 + 0.45, -1.6 + 0.45, busLen, 3.2, 0.8);
    ctx.fill();

    // Side mirrors
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(busLen / 2 - 0.4, -1.9, 0.45, 0.55);
    ctx.fillRect(busLen / 2 - 0.4, 1.35, 0.45, 0.55);

    // Stadtwerke Blue body rim + white roof
    ctx.fillStyle = '#005ca9';
    roundRect(ctx, -busLen / 2, -1.45, busLen, 2.9, 0.75);
    ctx.fill();
    ctx.fillStyle = '#f1f5f9';
    roundRect(ctx, -busLen / 2 + 0.35, -1.15, busLen - 0.7, 2.3, 0.5);
    ctx.fill();

    // Roof details (E-Bus battery pack + pantograph OR Gelenkbus joint + AC pods)
    if (busInfo.isGelenk) {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-0.85, -1.4, 1.7, 2.8);
      ctx.fillStyle = '#cbd5e1';
      roundRect(ctx, -4.8, -0.8, 2.4, 1.6, 0.3);
      ctx.fill();
      roundRect(ctx, 1.8, -0.8, 2.4, 1.6, 0.3);
      ctx.fill();
    } else if (busInfo.isElectric) {
      ctx.fillStyle = '#22c55e';
      roundRect(ctx, -3.4, -0.8, 5.6, 1.6, 0.35);
      ctx.fill();
      ctx.fillStyle = '#334155';
      ctx.fillRect(0.8, -0.55, 0.9, 1.1); // Pantograph base
    } else {
      ctx.fillStyle = '#cbd5e1';
      roundRect(ctx, -1.6, -0.8, 2.8, 1.6, 0.3);
      ctx.fill();
    }

    // Front windshield & white LED strip
    ctx.fillStyle = '#1e3a5f';
    ctx.fillRect(busLen / 2 - 0.78, -1.18, 0.62, 2.36);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(busLen / 2 - 0.22, -0.75, 0.16, 1.5);

    // Open door indicator strip on right side
    if (state.doorAnim > 0.1) {
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(busLen / 2 - 2.6, 1.38, 1.5, 0.35 * state.doorAnim);
    }

    // Rear brake lights
    if (state.brake || state.doorsOpen) {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(-busLen / 2, -1.1, 0.42, 0, Math.PI * 2);
      ctx.arc(-busLen / 2, 1.1, 0.42, 0, Math.PI * 2);
      ctx.fill();
    }

    // Blinkers
    if (state.blinker && Math.floor(state.tick / 16) % 2 === 0) {
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(busLen / 2, -1.38, 0.48, 0, Math.PI * 2);
      ctx.arc(busLen / 2, 1.38, 0.48, 0, Math.PI * 2);
      ctx.arc(-busLen / 2, -1.38, 0.48, 0, Math.PI * 2);
      ctx.arc(-busLen / 2, 1.38, 0.48, 0, Math.PI * 2);
      ctx.fill();
    }

    // Animated boarding/alighting passengers walking into/out of bus door!
    state.doorActors.forEach((actor) => {
      const p = actor.progress;
      const py = actor.kind === 'board' ? 5.2 + (1.2 - 5.2) * p : 1.2 + (5.2 - 1.2) * p;
      ctx.fillStyle = actor.color;
      ctx.beginPath();
      ctx.arc(busLen / 2 - 2.1 + actor.offset, py, 0.58, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(busLen / 2 - 2.1 + actor.offset, py, 0.32, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.restore();
    ctx.restore();

    // Rain overlay on top-down map
    if (state.rain) {
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.55)';
      ctx.lineWidth = 1.3;
      this.raindrops.forEach((d) => {
        d.y += d.speed;
        d.x -= d.wind;
        if (d.y > h + 20) {
          d.y = -20 - Math.random() * 100;
          d.x = Math.random() * (w + 120);
        }
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - d.wind * 1.3, d.y + d.len);
        ctx.stroke();
      });
    }

    ctx.restore();
  }
}

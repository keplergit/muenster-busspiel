import { roundRect } from './bus2dDraw.js';

function drawWheel2D(ctx, x, y, r, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#18181b';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(angle);
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.54, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-r * 0.45, 0); ctx.lineTo(r * 0.45, 0);
  ctx.moveTo(0, -r * 0.45); ctx.lineTo(0, r * 0.45);
  ctx.stroke();
  ctx.restore();
}

function drawBeacon2D(ctx, x, y, colorHex, glowRgba, isOn) {
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x - 4, y - 2, 8, 3);
  ctx.fillStyle = isOn ? colorHex : '#475569';
  roundRect(ctx, x - 3.5, y - 7, 7, 5.5, 2);
  ctx.fill();
  if (isOn) {
    const g = ctx.createRadialGradient(x, y - 5, 1, x, y - 5, 22);
    g.addColorStop(0, glowRgba);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y - 5, 22, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Draws a detailed oncoming vehicle in 2D side view (default drawn facing LEFT, mirrored if needed!)
 */
export function drawTrafficVehicle2D(ctx, x, roadY, scale, vehicle, tick, night, facingRight = false) {
  const blinkA = Math.floor(tick / 6) % 2 === 0;
  const blinkB = !blinkA;
  const wheelAngle = -(tick * 0.35);

  ctx.save();
  ctx.translate(x, roadY);
  ctx.scale(facingRight ? -scale : scale, scale);

  // Subtle headlight beam facing left (-X)
  if (night || vehicle.isEmergency) {
    const grad = ctx.createLinearGradient(-4, -18, -95, -14);
    grad.addColorStop(0, 'rgba(254, 249, 195, 0.58)');
    grad.addColorStop(1, 'rgba(254, 249, 195, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(-95, -36);
    ctx.lineTo(-95, -2);
    ctx.lineTo(0, -10);
    ctx.closePath();
    ctx.fill();
  }

  if (vehicle.type === 'car' || vehicle.type === 'police') {
    const isPol = vehicle.type === 'police';
    // Ground shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.beginPath();
    ctx.ellipse(42, 1, 40, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Lower body
    ctx.fillStyle = isPol ? '#e2e8f0' : vehicle.color;
    roundRect(ctx, 0, -26, 84, 20, 7);
    ctx.fill();

    // Cabin roof
    ctx.beginPath();
    ctx.moveTo(16, -25);
    ctx.lineTo(28, -42);
    ctx.lineTo(62, -42);
    ctx.lineTo(74, -25);
    ctx.closePath();
    ctx.fill();

    // NRW Police blue + neon-yellow stripe livery!
    if (isPol) {
      ctx.fillStyle = '#005ca9';
      ctx.fillRect(2, -18, 80, 9);
      ctx.fillStyle = '#bef264';
      ctx.fillRect(2, -21, 80, 3);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 7px system-ui, sans-serif';
      ctx.fillText('POLIZEI', 24, -11);
      // Blue light bar
      drawBeacon2D(ctx, 42, -42, '#38bdf8', 'rgba(56, 189, 248, 0.85)', blinkA);
      drawBeacon2D(ctx, 50, -42, '#2563eb', 'rgba(37, 99, 235, 0.85)', blinkB);
    }

    // Windows
    ctx.fillStyle = '#bae6fd';
    ctx.beginPath();
    ctx.moveTo(21, -26);
    ctx.lineTo(30, -39);
    ctx.lineTo(44, -39);
    ctx.lineTo(44, -26);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(47, -26);
    ctx.lineTo(47, -39);
    ctx.lineTo(60, -39);
    ctx.lineTo(68, -26);
    ctx.closePath();
    ctx.fill();

    // Headlight & taillight
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(0, -20, 4, 5);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(80, -20, 4, 5);

    drawWheel2D(ctx, 18, -6, 9, wheelAngle);
    drawWheel2D(ctx, 66, -6, 9, wheelAngle);
  } else if (vehicle.type === 'ambulance') {
    // Rettungswagen (RTW Münster: white box + red/neon-yellow stripe + red cross + blue beacons!)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.beginPath();
    ctx.ellipse(58, 1, 56, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cab (front left)
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, 0, -46, 36, 39, 7);
    ctx.fill();
    // Rear medical box
    roundRect(ctx, 32, -56, 84, 49, 5);
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Red & neon-yellow emergency stripe
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(2, -24, 112, 8);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(2, -16, 112, 3.5);

    // Red Cross emblem
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(68, -48, 6, 18);
    ctx.fillRect(62, -42, 18, 6);

    // Windshield
    ctx.fillStyle = '#7dd3fc';
    roundRect(ctx, 4, -42, 22, 17, 3);
    ctx.fill();

    // Front & rear blue beacons
    drawBeacon2D(ctx, 22, -46, '#38bdf8', 'rgba(56, 189, 248, 0.88)', blinkA);
    drawBeacon2D(ctx, 104, -56, '#2563eb', 'rgba(37, 99, 235, 0.88)', blinkB);

    drawWheel2D(ctx, 22, -7, 10.5, wheelAngle);
    drawWheel2D(ctx, 92, -7, 10.5, wheelAngle);
  } else if (vehicle.type === 'fire') {
    // Feuerwehr Münster Fire Engine (bright red, white stripe, silver shutters, roof ladder, blue beacons!)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.3)';
    ctx.beginPath();
    ctx.ellipse(72, 1, 70, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Main red truck body
    ctx.fillStyle = '#dc2626';
    roundRect(ctx, 0, -58, 144, 50, 6);
    ctx.fill();

    // White safety stripe
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(2, -22, 140, 7);

    // Silver equipment roller shutters
    ctx.fillStyle = '#cbd5e1';
    roundRect(ctx, 44, -50, 34, 24, 2);
    ctx.fill();
    roundRect(ctx, 84, -50, 34, 24, 2);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1;
    for (let y = -46; y <= -28; y += 4) {
      ctx.beginPath();
      ctx.moveTo(45, y); ctx.lineTo(77, y);
      ctx.moveTo(85, y); ctx.lineTo(117, y);
      ctx.stroke();
    }

    // Cab window
    ctx.fillStyle = '#93c5fd';
    roundRect(ctx, 4, -52, 28, 22, 3);
    ctx.fill();

    // Roof ladder!
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(42, -62); ctx.lineTo(138, -62);
    ctx.moveTo(42, -59); ctx.lineTo(138, -59);
    ctx.stroke();
    for (let lx = 48; lx <= 134; lx += 10) {
      ctx.beginPath();
      ctx.moveTo(lx, -62); ctx.lineTo(lx, -59);
      ctx.stroke();
    }

    // Dual flashing blue beacons
    drawBeacon2D(ctx, 18, -58, '#38bdf8', 'rgba(56, 189, 248, 0.9)', blinkA);
    drawBeacon2D(ctx, 132, -58, '#2563eb', 'rgba(37, 99, 235, 0.9)', blinkB);

    drawWheel2D(ctx, 26, -8, 11.5, wheelAngle);
    drawWheel2D(ctx, 112, -8, 11.5, wheelAngle);
  } else if (vehicle.type === 'garbage') {
    // AWM Münster Garbage Truck (orange cab & body + sloped rear compactor + flashing ORANGE beacon!)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.beginPath();
    ctx.ellipse(68, 1, 66, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Orange cab
    ctx.fillStyle = '#f97316';
    roundRect(ctx, 0, -54, 34, 46, 6);
    ctx.fill();
    ctx.fillStyle = '#bae6fd';
    roundRect(ctx, 4, -48, 22, 20, 3);
    ctx.fill();

    // Main white/orange refuse body
    ctx.fillStyle = '#f8fafc';
    roundRect(ctx, 34, -58, 76, 48, 4);
    ctx.fill();
    ctx.fillStyle = '#f97316';
    ctx.fillRect(36, -34, 72, 14);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 8px system-ui, sans-serif';
    ctx.fillText('AWM MÜNSTER', 42, -24);

    // Sloped rear compactor hopper
    ctx.fillStyle = '#ea580c';
    ctx.beginPath();
    ctx.moveTo(110, -58);
    ctx.lineTo(136, -38);
    ctx.lineTo(136, -10);
    ctx.lineTo(110, -10);
    ctx.closePath();
    ctx.fill();

    // Flashing ORANGE beacons (cab + rear!)
    drawBeacon2D(ctx, 18, -54, '#fb923c', 'rgba(251, 146, 60, 0.88)', blinkA);
    drawBeacon2D(ctx, 116, -56, '#f97316', 'rgba(249, 115, 22, 0.88)', blinkB);

    drawWheel2D(ctx, 22, -8, 11, wheelAngle);
    drawWheel2D(ctx, 94, -8, 11, wheelAngle);
    drawWheel2D(ctx, 118, -8, 11, wheelAngle);
  } else if (vehicle.type === 'truck') {
    // Classic Cargo Truck (LKW)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.beginPath();
    ctx.ellipse(72, 1, 70, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cab
    ctx.fillStyle = vehicle.color;
    roundRect(ctx, 0, -54, 34, 46, 6);
    ctx.fill();
    ctx.fillStyle = '#bae6fd';
    roundRect(ctx, 4, -48, 22, 20, 3);
    ctx.fill();

    // Cargo box
    ctx.fillStyle = '#f1f5f9';
    roundRect(ctx, 36, -64, 108, 54, 4);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(38, -36, 104, 10);

    drawWheel2D(ctx, 22, -8, 11, wheelAngle);
    drawWheel2D(ctx, 104, -8, 11, wheelAngle);
    drawWheel2D(ctx, 128, -8, 11, wheelAngle);
  } else if (vehicle.type === 'bus') {
    // Another oncoming Stadtwerke Münster Bus!
    ctx.fillStyle = 'rgba(15, 23, 42, 0.3)';
    ctx.beginPath();
    ctx.ellipse(86, 1, 84, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#005ca9';
    roundRect(ctx, 0, -64, 172, 56, 8);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(4, -58, 164, 28);
    ctx.fillStyle = '#7dd3fc';
    for (let wx = 8; wx < 150; wx += 36) {
      roundRect(ctx, wx, -55, 30, 22, 3);
      ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(2, -22, 168, 4);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(2, -18, 168, 3);

    // White LED line number
    ctx.fillStyle = '#090d16';
    roundRect(ctx, 6, -62, 34, 9, 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 7.5px ui-monospace, monospace';
    ctx.fillText(`${vehicle.lineNum} MS`, 10, -55);

    drawWheel2D(ctx, 34, -8, 12, wheelAngle);
    drawWheel2D(ctx, 134, -8, 12, wheelAngle);
  }

  ctx.restore();
}

/**
 * Draws oncoming traffic in 2D top-down ("Echte Strecke") mode!
 */
export function drawTrafficTopDown2D(ctx, x, z, heading, vehicle, tick) {
  const blink = Math.floor(tick / 6) % 2 === 0;
  ctx.save();
  ctx.translate(x, z);
  ctx.rotate(heading);

  const len =
    vehicle.type === 'bus' ? 9.2
      : vehicle.type === 'truck' || vehicle.type === 'fire' || vehicle.type === 'garbage' ? 7.6
        : vehicle.type === 'ambulance' ? 6.0
          : 4.4;
  const wid = vehicle.type === 'car' || vehicle.type === 'police' ? 2.1 : 2.6;

  // Shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.32)';
  roundRect(ctx, -len / 2 + 0.35, -wid / 2 + 0.35, len, wid, 0.55);
  ctx.fill();

  const bodyCol =
    vehicle.type === 'fire' ? '#dc2626'
      : vehicle.type === 'ambulance' ? '#ffffff'
        : vehicle.type === 'police' ? '#e2e8f0'
          : vehicle.type === 'garbage' ? '#f97316'
            : vehicle.type === 'bus' ? '#005ca9'
              : vehicle.color;

  ctx.fillStyle = bodyCol;
  roundRect(ctx, -len / 2, -wid / 2, len, wid, 0.55);
  ctx.fill();

  // Windshield
  ctx.fillStyle = '#1e3a5f';
  ctx.fillRect(len / 2 - 1.1, -wid / 2 + 0.25, 0.65, wid - 0.5);

  if (vehicle.type === 'fire') {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(-len / 2 + 0.6, -0.35, len - 2.2, 0.7); // Roof ladder
  } else if (vehicle.type === 'ambulance') {
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-0.8, -0.25, 1.6, 0.5);
    ctx.fillRect(-0.25, -0.8, 0.5, 1.6);
  } else if (vehicle.type === 'police') {
    ctx.fillStyle = '#005ca9';
    ctx.fillRect(-1.2, -wid / 2 + 0.15, 2.4, wid - 0.3);
  }

  // Flashing blue lights (emergency) or orange beacon (garbage truck)
  if (vehicle.isEmergency && blink) {
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(len / 2 - 1.6, 0, 1.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (vehicle.type === 'garbage' && blink) {
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.arc(len / 2 - 1.5, 0, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

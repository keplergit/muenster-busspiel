import { BUS_TYPES } from './routes.js';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function drawBus2D(ctx, x, y, scale, opts) {
  const info = BUS_TYPES[opts.busType] || BUS_TYPES.ebus;
  const isGelenk = info.isGelenk;
  const isEbus = info.isElectric;
  const totalW = isGelenk ? 290 : 200;
  const h = 76;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Soft ground shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.3)';
  ctx.beginPath();
  ctx.ellipse(totalW / 2, h + 7, totalW * 0.49, 8.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Headlight beam
  if (opts.light || opts.night) {
    const grad = ctx.createLinearGradient(totalW, h - 18, totalW + 195, h - 8);
    grad.addColorStop(0, opts.night ? 'rgba(254, 249, 195, 0.88)' : 'rgba(254, 249, 195, 0.5)');
    grad.addColorStop(1, 'rgba(254, 249, 195, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(totalW - 2, h - 22);
    ctx.lineTo(totalW + 195, h - 54);
    ctx.lineTo(totalW + 195, h + 18);
    ctx.lineTo(totalW - 2, h - 8);
    ctx.closePath();
    ctx.fill();
  }

  // Roof fairing + E-Bus Pantograph (Opportunity Charging Münster!)
  if (isEbus) {
    ctx.fillStyle = '#e2e8f0';
    roundRect(ctx, 20, -10, totalW - 58, 12, 5);
    ctx.fill();
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(24, -4, totalW - 66, 3);

    // Pantograph on front roof (extends upward when charging!)
    const pExt = (opts.pantographExtend || 0) * 22;
    const px = totalW - 62;
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(px - 8, -10);
    ctx.lineTo(px + 4, -15 - pExt * 0.5);
    ctx.lineTo(px - 4, -20 - pExt);
    ctx.stroke();
    ctx.fillStyle = '#475569';
    ctx.fillRect(px - 14, -22 - pExt, 20, 3.5);
  } else {
    // Classic roof AC pod
    ctx.fillStyle = '#e2e8f0';
    roundRect(ctx, isGelenk ? 44 : 56, -8, 54, 9, 4);
    ctx.fill();
    if (isGelenk) {
      roundRect(ctx, 184, -8, 48, 9, 4);
      ctx.fill();
    }
  }

  // Main body silhouette with sloped eCitaro front
  const bodyGrad = ctx.createLinearGradient(0, 0, 0, h);
  bodyGrad.addColorStop(0, '#0072ce');
  bodyGrad.addColorStop(0.55, '#005ca9');
  bodyGrad.addColorStop(1, '#00427a');

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.lineTo(totalW - 16, 0);
  ctx.quadraticCurveTo(totalW - 4, 0, totalW - 1, 16);
  ctx.lineTo(totalW, h - 10);
  ctx.quadraticCurveTo(totalW, h, totalW - 10, h);
  ctx.lineTo(10, h);
  ctx.quadraticCurveTo(0, h, 0, h - 10);
  ctx.lineTo(0, 10);
  ctx.quadraticCurveTo(0, 0, 10, 0);
  ctx.closePath();
  ctx.fillStyle = bodyGrad;
  ctx.fill();
  ctx.clip();

  // White roof edge strip
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, totalW, 5);

  // Continuous dark eCitaro window band
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(6, 7, totalW - 8, 35);

  // Sweeping Münster white & green/cyan wave on lower blue body
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, h - 18);
  ctx.quadraticCurveTo(totalW * 0.45, h - 28, totalW, h - 22);
  ctx.lineTo(totalW, h - 16);
  ctx.quadraticCurveTo(totalW * 0.45, h - 21, 0, h - 12);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = isEbus ? '#22c55e' : '#38bdf8';
  ctx.beginPath();
  ctx.moveTo(0, h - 12);
  ctx.quadraticCurveTo(totalW * 0.45, h - 21, totalW, h - 16);
  ctx.lineTo(totalW, h - 11);
  ctx.quadraticCurveTo(totalW * 0.45, h - 16, 0, h - 7);
  ctx.closePath();
  ctx.fill();

  // Stadtwerke Münster side lettering (always readable even when bus drives right-to-left!)
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = '800 7.5px system-ui, sans-serif';
  if (opts.facingLeft) {
    ctx.translate(64, h - 25);
    ctx.scale(-1, 1);
    ctx.fillText('STADTWERKE MÜNSTER', -50, 0);
  } else {
    ctx.fillText('STADTWERKE MÜNSTER', 14, h - 25);
  }
  ctx.restore();

  // Subtle top gloss reflection
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(0, 42, totalW, 7);

  ctx.restore();

  // Gelenkbus ribbed accordion joint
  if (isGelenk) {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(124, 1, 22, h - 2);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.6;
    for (let gx = 127; gx <= 143; gx += 4) {
      ctx.beginPath();
      ctx.moveTo(gx, 2);
      ctx.lineTo(gx, h - 2);
      ctx.stroke();
    }
  }

  // Tinted glass windows with interior seats & yellow handrails
  const winGrad = ctx.createLinearGradient(0, 10, 0, 40);
  if (opts.night) {
    winGrad.addColorStop(0, '#fef08a');
    winGrad.addColorStop(1, '#fde047');
  } else {
    winGrad.addColorStop(0, '#7dd3fc');
    winGrad.addColorStop(0.5, '#bae6fd');
    winGrad.addColorStop(1, '#38bdf8');
  }

  const windowRects = isGelenk
    ? [
        [10, 10, 44, 29],
        [59, 10, 58, 29],
        [152, 10, 52, 29],
        [209, 10, 42, 29],
        [256, 10, 30, 32]
      ]
    : [
        [10, 10, 46, 29],
        [61, 10, 52, 29],
        [118, 10, 42, 29],
        [165, 10, 31, 32]
      ];

  windowRects.forEach(([wx, wy, ww, wh], idx) => {
    ctx.fillStyle = winGrad;
    roundRect(ctx, wx, wy, ww, wh, 3.5);
    ctx.fill();

    // Yellow handrail inside passenger windows
    if (idx < windowRects.length - 1) {
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.75)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(wx + 4, wy + 13);
      ctx.lineTo(wx + ww - 4, wy + 13);
      ctx.stroke();
    }

    // Diagonal glass shine
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.moveTo(wx + 4, wy);
    ctx.lineTo(wx + 14, wy);
    ctx.lineTo(wx + 6, wy + wh);
    ctx.lineTo(wx, wy + wh);
    ctx.closePath();
    ctx.fill();
  });

  // Passengers inside windows
  const paxCount = Math.min(opts.passengers || 0, isGelenk ? 5 : 3);
  const seatXs = isGelenk ? [30, 82, 174, 224, 100] : [30, 84, 136];
  const paxColors = ['#e11d48', '#2563eb', '#f59e0b', '#16a34a', '#9333ea'];
  for (let i = 0; i < paxCount; i++) {
    const px = seatXs[i];
    ctx.fillStyle = paxColors[i % paxColors.length];
    roundRect(ctx, px - 5.5, 29, 11, 10, 3);
    ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(px, 24.5, 4.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Driver behind steering wheel
  ctx.fillStyle = '#1e3a8a';
  roundRect(ctx, totalW - 26, 30, 10, 11, 3);
  ctx.fill();
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(totalW - 21, 25, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(totalW - 13, 38);
  ctx.lineTo(totalW - 10, 31);
  ctx.stroke();

  // Animated glass doors
  const doorXs = isGelenk ? [78, 214] : [122];
  doorXs.forEach((dx) => {
    ctx.fillStyle = '#0f172a';
    roundRect(ctx, dx, 11, 27, h - 14, 3);
    ctx.fill();
    const openPx = (opts.doorAnim || 0) * 11.5;
    ctx.fillStyle = 'rgba(224, 242, 254, 0.9)';
    ctx.strokeStyle = '#005ca9';
    ctx.lineWidth = 1.4;
    ctx.fillRect(dx + 1 - openPx, 12, 11.5, h - 16);
    ctx.strokeRect(dx + 1 - openPx, 12, 11.5, h - 16);
    ctx.fillRect(dx + 14.5 + openPx, 12, 11.5, h - 16);
    ctx.strokeRect(dx + 14.5 + openPx, 12, 11.5, h - 16);
  });

  // Modern Stadtwerke Münster WHITE LED Matrix (front with line + destination, rear with line number!)
  const lineStr = String(opts.lineNum || '16');
  const destStr = String(opts.destText || 'Mecklenbeck').slice(0, 12);

  // Rear LED number display (back top of bus)
  ctx.fillStyle = '#090d16';
  roundRect(ctx, 4, 2.5, 22, 10.5, 2.5);
  ctx.fill();
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 8px ui-monospace, monospace';
  if (opts.facingLeft) {
    ctx.translate(15, 10.2);
    ctx.scale(-1, 1);
    ctx.textAlign = 'center';
    ctx.fillText(lineStr, 0, 0);
  } else {
    ctx.fillText(lineStr, 7.5, 10.2);
  }
  ctx.restore();

  // Front LED destination display (line number + end stop, e.g. "16 Mecklenbeck")
  const frontLedW = 86;
  const frontLedX = totalW - frontLedW - 6;
  ctx.fillStyle = '#090d16';
  roundRect(ctx, frontLedX, 2.5, frontLedW, 11, 2.5);
  ctx.fill();
  ctx.save();
  if (opts.facingLeft) {
    ctx.translate(frontLedX + frontLedW / 2, 0);
    ctx.scale(-1, 1);
    ctx.translate(-(frontLedX + frontLedW / 2), 0);
  }
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(frontLedX + 20, 4.5, 1.4, 7);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 8px ui-monospace, monospace';
  ctx.fillText(lineStr, frontLedX + 4, 10.6);
  ctx.font = '800 7.2px system-ui, sans-serif';
  ctx.fillText(destStr, frontLedX + 24, 10.4);
  ctx.restore();

  // Side mirror arm
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(totalW - 2, 19);
  ctx.lineTo(totalW + 6, 17);
  ctx.stroke();
  ctx.fillStyle = '#1e293b';
  roundRect(ctx, totalW + 4, 15, 4.5, 11, 2);
  ctx.fill();

  // Front LED DRL & Rear Brake lights
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, totalW - 5, h - 18, 5, 5, 2);
  ctx.fill();

  const braking = Boolean(opts.braking || (opts.doorAnim || 0) > 0.2);
  ctx.fillStyle = braking ? '#ff2a2a' : '#991b1b';
  roundRect(ctx, 0, h - 20, 4.5, 9, 2);
  ctx.fill();
  if (braking) {
    ctx.fillStyle = 'rgba(239, 68, 68, 0.45)';
    ctx.beginPath();
    ctx.arc(0, h - 15, 11, 0, Math.PI * 2);
    ctx.fill();
  }

  // Detailed 2D Windshield Wiper positioned properly on the UPPER windshield (y = 12..39)
  const frontWinX = isGelenk ? 256 : 165;
  const pivotX = frontWinX + 26;
  const pivotY = 39;

  ctx.save();
  // Clip wiper cleanly to the front windshield area
  roundRect(ctx, frontWinX, 10, 31, 32, 3.5);
  ctx.clip();

  // In Canvas (Y-down), rotating a left-pointing vector (-r, 0) by POSITIVE angle sweeps UPWARD!
  const sweep = opts.rain ? Math.sin(opts.wiperAngle || 0) * 0.5 + 0.5 : 0.05;
  const armAngle = 0.22 + sweep * 1.16; // +0.22 rad (lower glass) up to +1.38 rad (top of windshield!)

  // Soft cleared-water arc shine on upper windshield while wiping
  if (opts.rain) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY);
    ctx.arc(pivotX, pivotY, 26, Math.PI + 0.2, Math.PI + 1.42);
    ctx.closePath();
    ctx.fill();
  }

  ctx.translate(pivotX, pivotY);
  ctx.rotate(armAngle);

  // Metal wiper arm reaching up across windshield
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-14, 0);
  ctx.stroke();

  // Sleek curved rubber blade at upper part of arm
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-10, -2.5);
  ctx.quadraticCurveTo(-18, -1.2, -25, 1.5);
  ctx.stroke();

  // Pivot hub cap
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Blinker
  if (opts.blinker && Math.floor((opts.tick || 0) / 16) % 2 === 0) {
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(totalW - 3, h - 12, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(4, h - 11, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Honk sound waves
  if ((opts.honkFlash || 0) > 0) {
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(totalW + 12, h - 22, 9, -0.75, 0.75);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(totalW + 18, h - 22, 16, -0.75, 0.75);
    ctx.stroke();
  }

  // Wheel arches + detailed alloy wheels
  const wheelXs = isGelenk ? [48, 174, 242] : [44, 154];
  wheelXs.forEach((wx) => {
    // Dark wheel well arch
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(wx, h, 17, Math.PI, 0);
    ctx.fill();

    ctx.save();
    ctx.translate(wx, h);
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.arc(0, 0, 14.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(opts.wheelAngle || 0);
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();

    // Alloy spokes
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.8;
    for (let a = 0; a < 5; a++) {
      const rad = (a * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(rad) * 7.2, Math.sin(rad) * 7.2);
      ctx.stroke();
    }
    // Stadtwerke blue hub cap
    ctx.fillStyle = '#005ca9';
    ctx.beginPath();
    ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  ctx.restore();
}

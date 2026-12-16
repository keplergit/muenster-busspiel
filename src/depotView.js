import { BUS_TYPES } from './routes.js';
import { getCurrentRoute, state } from './state.js';
import { drawBus2D, roundRect } from './bus2dDraw.js';

export class DepotRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.pantoExtend = 0;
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
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    // Depot hall wall & skylight
    const hallGrad = ctx.createLinearGradient(0, 0, 0, h);
    hallGrad.addColorStop(0, '#dbeafe');
    hallGrad.addColorStop(0.65, '#e2e8f0');
    hallGrad.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = hallGrad;
    ctx.fillRect(0, 0, w, h - 32);

    // Steel beams & windows
    ctx.fillStyle = 'rgba(0, 92, 169, 0.1)';
    for (let px = 32; px < w; px += 110) {
      ctx.fillRect(px, 0, 14, h - 32);
    }

    // Concrete floor with yellow safety stripe
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, h - 32, w, 32);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, h - 34, w, 3);

    const info = BUS_TYPES[state.busType];
    const scale = Math.min(1.24, Math.max(0.8, w / 490));
    const busW = (info.isGelenk ? 290 : 200) * scale;
    const bx = (w - busW) / 2;
    const by = h - 34 - 90 * scale;
    const route = getCurrentRoute();

    // Smooth pantograph extension when charging!
    const targetPanto = state.charging && info.isElectric ? 1 : 0;
    this.pantoExtend += (targetPanto - this.pantoExtend) * 0.12;

    // Opportunity-Charging overhead mast (authentic Stadtwerke Münster!)
    if (state.charging) {
      const mastX = bx + busW - 64 * scale;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(mastX + 26, by - 46 * scale, 10, 136 * scale);
      ctx.fillStyle = '#22c55e';
      roundRect(ctx, mastX - 24, by - 48 * scale, 64, 14, 5);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 9px system-ui, sans-serif';
      ctx.fillText('⚡ 350 kW', mastX - 16, by - 38 * scale);
    }

    drawBus2D(ctx, bx, by, scale, {
      busType: state.busType,
      lineNum: route.num,
      destText: route.shortDest,
      doorAnim: 0,
      light: false,
      night: false,
      blinker: false,
      rain: false,
      braking: false,
      pantographExtend: this.pantoExtend,
      honkFlash: state.honkFlash,
      passengers: 0,
      wheelAngle: 0,
      tick: state.tick
    });

    // Waschstraße animation
    if (state.washing) {
      ctx.fillStyle = '#005ca9';
      roundRect(ctx, bx - 18, by - 26, busW + 36, 16, 6);
      ctx.fill();

      const brushX = bx + (Math.sin(state.tick * 0.045) * 0.5 + 0.5) * busW;
      ctx.fillStyle = 'rgba(56, 189, 248, 0.82)';
      roundRect(ctx, brushX - 15, by - 12, 30, 96 * scale, 12);
      ctx.fill();

      // Bristles
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 2;
      for (let byOff = 0; byOff < 86 * scale; byOff += 10) {
        ctx.beginPath();
        ctx.moveTo(brushX - 13, by - 6 + byOff);
        ctx.lineTo(brushX + 13, by - 6 + byOff);
        ctx.stroke();
      }

      // Foam bubbles
      for (let i = 0; i < 28; i++) {
        const fx = bx + ((i * 29 + state.tick * 2.2) % busW);
        const fy = by + 8 + ((i * 17 + Math.sin(state.tick * 0.08 + i) * 18) % (74 * scale));
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.beginPath();
        ctx.arc(fx, fy, 4.5 + (i % 6), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Charging battery progress bar
    if (state.charging) {
      state.batteryPct = Math.min(100, state.batteryPct + 0.22);
      const barW = 156;
      const barX = (w - barW) / 2;
      ctx.fillStyle = '#0f172a';
      roundRect(ctx, barX, 12, barW, 24, 8);
      ctx.fill();
      ctx.fillStyle = '#22c55e';
      roundRect(ctx, barX + 3, 15, ((barW - 6) * state.batteryPct) / 100, 18, 5);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.fillText(`⚡ ${Math.round(state.batteryPct)}% geladen`, barX + 30, 28);
    }

    ctx.restore();
  }
}

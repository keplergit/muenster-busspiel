import { getCurrentRoute, state } from './state.js';
import { getRealTrack, sampleRealTrack } from './realTrack.js';

export function renderMinimap(canvas) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const route = getCurrentRoute();
  const track = getRealTrack(route.id);
  const b = track.bounds;
  const spanX = Math.max(40, b.maxX - b.minX);
  const spanZ = Math.max(40, b.maxZ - b.minZ);
  const pad = 20;
  const scale = Math.min((w - pad * 2) / spanX, (h - pad * 2) / spanZ);
  const cx = (b.minX + b.maxX) / 2;
  const cz = (b.minZ + b.maxZ) / 2;

  const toX = (x) => w / 2 + (x - cx) * scale;
  const toY = (z) => h / 2 + (z - cz) * scale;

  // Title
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '800 11px system-ui, sans-serif';
  ctx.fillText(`Linie ${route.num} Plan`, 10, 16);

  // Track outline
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 6;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  track.samples.forEach((s, i) => {
    if (i === 0) ctx.moveTo(toX(s.x), toY(s.z));
    else ctx.lineTo(toX(s.x), toY(s.z));
  });
  ctx.closePath();
  ctx.stroke();

  ctx.strokeStyle = route.color;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Yellow H stop dots
  track.stops.forEach((st) => {
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#15803d';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(toX(st.x), toY(st.z), 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  // Live bus dot + heading arrow
  const pose = sampleRealTrack(track, state.distanceM, state.turnaround.reversed);
  const bx = toX(pose.x);
  const by = toY(pose.z);

  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(bx, by, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(bx, by, 4, 0, Math.PI * 2);
  ctx.fill();
}

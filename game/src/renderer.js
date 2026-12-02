import { CROPS, CROP_ORDER } from './crops.js';
import { getCropStage, GRID } from './garden.js';

export const LAYOUT = {
  width: 1280,
  height: 720,
  bedX: 160,
  bedY: 132,
  bedW: 122,
  bedH: 102,
  gap: 14,
};

export function getBedRect(col, row) {
  return {
    x: LAYOUT.bedX + col * (LAYOUT.bedW + LAYOUT.gap),
    y: LAYOUT.bedY + row * (LAYOUT.bedH + LAYOUT.gap),
    w: LAYOUT.bedW,
    h: LAYOUT.bedH,
  };
}

export function renderGarden(ctx, state) {
  const { width, height } = LAYOUT;

  // Lush meadow backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, '#1e2c1c');
  bgGrad.addColorStop(1, '#151e13');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Wooden garden border frame around beds
  const frameX = LAYOUT.bedX - 24;
  const frameY = LAYOUT.bedY - 22;
  const frameW = GRID.cols * (LAYOUT.bedW + LAYOUT.gap) - LAYOUT.gap + 48;
  const frameH = GRID.rows * (LAYOUT.bedH + LAYOUT.gap) - LAYOUT.gap + 44;
  ctx.fillStyle = '#2d2218';
  ctx.strokeStyle = '#5c4430';
  ctx.lineWidth = 4;
  roundRect(ctx, frameX, frameY, frameW, frameH, 16, true, true);

  // Render 6x4 raised beds
  for (let i = 0; i < state.beds.length; i++) {
    const bed = state.beds[i];
    const rect = getBedRect(bed.col, bed.row);
    drawBed(ctx, bed, rect, i === state.hoveredBed);
  }

  // Top Calendar & Season Header
  drawTopCalendar(ctx, state);

  // Bottom Seed & Harvest Inventory Dock
  drawBottomInventory(ctx, state);

  // Watering can in hand (rendered at hovered bed / cursor when water tool active)
  if (state.tool === 'water') {
    drawWateringCan(ctx, state.cursorX + 18, state.cursorY - 12);
  }
}

function drawBed(ctx, bed, rect, hovered) {
  // Soil color reflects moisture
  ctx.fillStyle = bed.moisture > 0 ? '#3e2718' : '#6b4c35';
  ctx.strokeStyle = hovered ? '#ffd166' : '#4a3322';
  ctx.lineWidth = hovered ? 3 : 2;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10, true, true);

  // Moisture droplets indicator in top-right of bed
  for (let m = 0; m < 2; m++) {
    ctx.fillStyle = m < bed.moisture ? '#4cc9f0' : 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.arc(rect.x + rect.w - 14 - m * 12, rect.y + 14, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  if (bed.cropId) {
    const crop = CROPS[bed.cropId];
    const stage = getCropStage(bed);
    const cx = rect.x + rect.w / 2;
    const cy = rect.y + rect.h * 0.62;
    drawCropSprite(ctx, crop, stage, cx, cy);

    // Stage/days pill at bottom of bed
    ctx.font = 'bold 11px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = stage === 3 ? '#ffd166' : '#cbd5e1';
    const label = stage === 3 ? 'RIPE!' : `${bed.age}/${crop.days}d`;
    ctx.fillText(label, cx, rect.y + rect.h - 10);
  }
}

function drawCropSprite(ctx, crop, stage, cx, cy) {
  if (stage === 0) {
    // Sown seeds
    ctx.fillStyle = '#e9c46a';
    for (const dx of [-10, 0, 10]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx, cy + 6, 4, 2.5, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  if (stage === 1) {
    // Young sprout
    ctx.strokeStyle = crop.leafColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 12);
    ctx.lineTo(cx, cy - 6);
    ctx.stroke();
    ctx.fillStyle = crop.leafColor;
    ctx.beginPath();
    ctx.ellipse(cx - 7, cy - 5, 7, 4, -0.5, 0, Math.PI * 2);
    ctx.ellipse(cx + 7, cy - 5, 7, 4, 0.5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (stage === 2) {
    // Leafy budding plant
    ctx.fillStyle = crop.leafColor;
    for (const [dx, dy, rot] of [[-14, 0, -0.5], [14, 0, 0.5], [-8, -12, -0.3], [8, -12, 0.3]]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx, cy + dy, 10, 5.5, rot, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(cx, cy - 12, 6, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  // Stage 3: Full ripe crop
  ctx.fillStyle = crop.leafColor;
  for (const [dx, dy, rot] of [[-18, 4, -0.5], [18, 4, 0.5], [-12, -10, -0.3], [12, -10, 0.3]]) {
    ctx.beginPath();
    ctx.ellipse(cx + dx, cy + dy, 12, 6, rot, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.save();
  ctx.shadowColor = crop.color;
  ctx.shadowBlur = 12;
  ctx.fillStyle = crop.color;
  ctx.beginPath();
  ctx.arc(cx, cy - 8, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.arc(cx - 5, cy - 13, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTopCalendar(ctx, state) {
  ctx.fillStyle = '#1b2419';
  ctx.fillRect(0, 0, LAYOUT.width, 92);
  ctx.strokeStyle = '#3b4e35';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 92);
  ctx.lineTo(LAYOUT.width, 92);
  ctx.stroke();

  // Title & Gold
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#e9f5db';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText('Solstice Garden', 24, 30);

  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 20px ui-monospace, monospace';
  ctx.fillText(`GOLD: ${state.gold}g`, 24, 64);

  // Season Calendar Strip
  const calX = 270;
  ctx.fillStyle = '#cfe1b9';
  ctx.font = 'bold 13px ui-monospace, monospace';
  const weather = state.forecast[state.day - 1] ?? 'Sunny';
  ctx.fillText(`${state.season} CALENDAR · DAY ${String(state.day).padStart(2, '0')} / ${GRID.seasonDays} · WEATHER: ${weather.toUpperCase()}`, calX, 24);

  for (let d = 1; d <= GRID.seasonDays; d++) {
    const dx = calX + (d - 1) * 48;
    const dy = 42;
    const isToday = d === state.day;
    const w = state.forecast[d - 1];
    ctx.fillStyle = isToday ? '#ffd166' : d < state.day ? '#283625' : '#2f3e2c';
    ctx.strokeStyle = isToday ? '#ffffff' : '#4a6044';
    ctx.lineWidth = isToday ? 2 : 1;
    roundRect(ctx, dx, dy, 42, 36, 6, true, true);

    ctx.textAlign = 'center';
    ctx.fillStyle = isToday ? '#1b2419' : '#e9f5db';
    ctx.font = 'bold 12px ui-monospace, monospace';
    ctx.fillText(String(d).padStart(2, '0'), dx + 21, dy + 13);
    ctx.font = '10px ui-monospace, monospace';
    ctx.fillStyle = isToday ? '#1b2419' : w === 'Rainy' ? '#4cc9f0' : '#a3b18a';
    ctx.fillText(w === 'Rainy' ? 'RAIN' : w === 'Sunny' ? 'SUN' : 'CLR', dx + 21, dy + 27);
  }

  // End Day Button
  ctx.fillStyle = '#52b788';
  ctx.strokeStyle = '#95d5b2';
  ctx.lineWidth = 2;
  roundRect(ctx, 1080, 22, 176, 48, 10, true, true);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#081c15';
  ctx.font = 'bold 16px ui-monospace, monospace';
  ctx.fillText('END DAY [SPACE]', 1168, 46);
}

function drawBottomInventory(ctx, state) {
  ctx.fillStyle = '#1b2419';
  ctx.fillRect(0, 602, LAYOUT.width, 118);
  ctx.strokeStyle = '#3b4e35';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 602);
  ctx.lineTo(LAYOUT.width, 602);
  ctx.stroke();

  // Toast status line
  ctx.textAlign = 'left';
  ctx.fillStyle = '#e9f5db';
  ctx.font = '13px ui-monospace, monospace';
  ctx.fillText(state.toast, 24, 620);

  // Watering can slot
  const canActive = state.tool === 'water';
  ctx.fillStyle = canActive ? '#2d4a3e' : '#253222';
  ctx.strokeStyle = canActive ? '#4cc9f0' : '#4a6044';
  ctx.lineWidth = canActive ? 3 : 1.5;
  roundRect(ctx, 24, 636, 170, 68, 10, true, true);
  drawWateringCan(ctx, 56, 672);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 13px ui-monospace, monospace';
  ctx.fillText('[1] WATER CAN', 84, 658);
  ctx.fillStyle = '#4cc9f0';
  ctx.fillText(`${state.waterCan}/${state.maxWaterCan} uses`, 84, 680);

  // Seed & Harvest Inventory slots
  CROP_ORDER.forEach((id, idx) => {
    const crop = CROPS[id];
    const sx = 212 + idx * 258;
    const sy = 636;
    const active = state.tool === 'seed' && state.selectedSeed === id;
    ctx.fillStyle = active ? '#34472f' : '#253222';
    ctx.strokeStyle = active ? '#ffd166' : '#4a6044';
    ctx.lineWidth = active ? 3 : 1.5;
    roundRect(ctx, sx, sy, 244, 68, 10, true, true);

    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(sx + 28, sy + 34, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 13px ui-monospace, monospace';
    ctx.fillText(`[${idx + 2}] ${crop.name} (${crop.short})`, sx + 52, sy + 22);
    ctx.fillStyle = '#ffd166';
    ctx.font = '12px ui-monospace, monospace';
    ctx.fillText(`Seeds: ${state.seeds[id]} (${crop.seedCost}g) · Sold: ${state.harvest[id]}`, sx + 52, sy + 46);
  });
}

function drawWateringCan(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#4cc9f0';
  ctx.strokeStyle = '#023e8a';
  ctx.lineWidth = 2;
  ctx.fillRect(-12, -8, 22, 18);
  ctx.strokeRect(-12, -8, 22, 18);
  // Spout
  ctx.beginPath();
  ctx.moveTo(10, 2);
  ctx.lineTo(22, -8);
  ctx.lineTo(24, -4);
  ctx.lineTo(10, 8);
  ctx.closePath();
  ctx.fill();
  // Handle
  ctx.beginPath();
  ctx.arc(-10, -2, 8, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r, fill, stroke) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  if (fill) ctx.fill();
  if (stroke) ctx.stroke();
}

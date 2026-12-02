import { GardenAudio } from './audio.js';
import { CROP_ORDER } from './crops.js';
import { advanceDay, buySeed, createGardenState, GRID, interactBed } from './garden.js';
import { getBedRect, LAYOUT, renderGarden } from './renderer.js';

const canvas = document.getElementById('garden');
const ctx = canvas.getContext('2d');
const audio = new GardenAudio();

const params = new URLSearchParams(window.location.search);
const shotMode = params.get('shot');
const seedParam = Number(params.get('seed') ?? '1') || 1;

const state = createGardenState(seedParam);

function canvasCoords(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) / rect.width) * LAYOUT.width,
    y: ((e.clientY - rect.top) / rect.height) * LAYOUT.height,
  };
}

function findBedAt(x, y) {
  for (let i = 0; i < state.beds.length; i++) {
    const b = state.beds[i];
    const r = getBedRect(b.col, b.row);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
      return i;
    }
  }
  return -1;
}

canvas.addEventListener('mousemove', (e) => {
  const { x, y } = canvasCoords(e);
  state.cursorX = x;
  state.cursorY = y;
  state.hoveredBed = findBedAt(x, y);
  renderGarden(ctx, state);
});

canvas.addEventListener('mousedown', (e) => {
  const { x, y } = canvasCoords(e);
  state.cursorX = x;
  state.cursorY = y;

  // End Day button
  if (x >= 1080 && x <= 1256 && y >= 22 && y <= 70) {
    advanceDay(state, audio);
    renderGarden(ctx, state);
    return;
  }

  // Water can slot
  if (x >= 24 && x <= 194 && y >= 636 && y <= 704) {
    state.tool = 'water';
    state.toast = 'Watering can selected. Click any bed to water.';
    renderGarden(ctx, state);
    return;
  }

  // Seed slots
  for (let idx = 0; idx < CROP_ORDER.length; idx++) {
    const sx = 212 + idx * 258;
    if (x >= sx && x <= sx + 244 && y >= 636 && y <= 704) {
      const id = CROP_ORDER[idx];
      if (state.seeds[id] <= 0) {
        buySeed(state, id);
      } else {
        state.selectedSeed = id;
        state.tool = 'seed';
      }
      renderGarden(ctx, state);
      return;
    }
  }

  const bedIdx = findBedAt(x, y);
  if (bedIdx !== -1) {
    interactBed(state, bedIdx, audio);
    renderGarden(ctx, state);
  }
});

window.addEventListener('keydown', (e) => {
  if (e.code === 'Digit1') {
    state.tool = 'water';
  } else if (e.code === 'Digit2') {
    state.tool = 'seed';
    state.selectedSeed = CROP_ORDER[0];
  } else if (e.code === 'Digit3') {
    state.tool = 'seed';
    state.selectedSeed = CROP_ORDER[1];
  } else if (e.code === 'Digit4') {
    state.tool = 'seed';
    state.selectedSeed = CROP_ORDER[2];
  } else if (e.code === 'Digit5') {
    state.tool = 'seed';
    state.selectedSeed = CROP_ORDER[3];
  } else if (e.code === 'Space' || e.code === 'KeyN') {
    e.preventDefault();
    advanceDay(state, audio);
  }
  renderGarden(ctx, state);
});

function setupShot(mode) {
  // Populate beds with multi-stage crops for screenshots
  const plan = [
    [0, 'radish', 2, 2], [1, 'radish', 1, 2], [2, 'sunberry', 3, 1], [3, 'sunberry', 2, 2],
    [6, 'moonmelon', 4, 2], [7, 'moonmelon', 2, 1], [8, 'starbloom', 5, 2], [9, 'starbloom', 1, 2],
    [12, 'radish', 0, 2], [13, 'sunberry', 1, 0], [14, 'moonmelon', 5, 2], [15, 'starbloom', 7, 2],
  ];
  if (mode === 'day1') {
    state.day = 1;
    state.tool = 'seed';
    state.beds[0].cropId = 'radish'; state.beds[0].age = 0; state.beds[0].moisture = 2;
    state.beds[1].cropId = 'sunberry'; state.beds[1].age = 0; state.beds[1].moisture = 2;
    state.beds[6].cropId = 'moonmelon'; state.beds[6].age = 0; state.beds[6].moisture = 1;
    state.hoveredBed = 2;
  } else if (mode === 'day3') {
    state.day = 3;
    state.tool = 'water';
    state.waterCan = 8;
    state.cursorX = 560;
    state.cursorY = 300;
    for (const [idx, crop, age, moist] of plan) {
      state.beds[idx].cropId = crop;
      state.beds[idx].age = Math.min(age, 2);
      state.beds[idx].moisture = moist;
    }
    state.beds[0].age = 2;
    state.harvest.radish = 2;
    state.gold = 172;
    state.hoveredBed = 9;
  } else if (mode === 'harvest') {
    state.day = 8;
    state.tool = 'water';
    state.waterCan = 10;
    state.cursorX = 620;
    state.cursorY = 380;
    for (const [idx, crop, age, moist] of plan) {
      state.beds[idx].cropId = crop;
      state.beds[idx].age = age;
      state.beds[idx].moisture = moist;
    }
    state.harvest = { radish: 5, sunberry: 3, moonmelon: 2, starbloom: 1 };
    state.gold = 540;
    state.hoveredBed = 15;
    state.toast = 'Day 8 (Sunny): Starbloom & Moonmelon are RIPE for harvest!';
  }
}

if (shotMode) {
  setupShot(shotMode);
}
renderGarden(ctx, state);

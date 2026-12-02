import { CROPS, CROP_ORDER } from './crops.js';

export const GRID = {
  cols: 6,
  rows: 4,
  seasonDays: 14,
};

export const WEATHERS = ['Sunny', 'Clear', 'Rainy', 'Breezy'];

export function createRng(seed = 1) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createGardenState(seed = 1) {
  const rng = createRng(seed);
  const beds = [];
  for (let r = 0; r < GRID.rows; r++) {
    for (let c = 0; c < GRID.cols; c++) {
      beds.push({
        col: c,
        row: r,
        cropId: null,
        age: 0,
        moisture: 0,
        fertility: 1.0,
      });
    }
  }

  const forecast = [];
  for (let d = 0; d < GRID.seasonDays; d++) {
    forecast.push(d % 4 === 2 ? 'Rainy' : WEATHERS[Math.floor(rng() * WEATHERS.length)]);
  }

  return {
    rng,
    day: 1,
    season: 'SPRING',
    gold: 120,
    waterCan: 12,
    maxWaterCan: 12,
    tool: 'water',
    selectedSeed: 'radish',
    seeds: { radish: 4, sunberry: 3, moonmelon: 1, starbloom: 1 },
    harvest: { radish: 0, sunberry: 0, moonmelon: 0, starbloom: 0 },
    beds,
    forecast,
    hoveredBed: 9,
    cursorX: 640,
    cursorY: 360,
    toast: 'Plant seeds, water beds, and end the day to grow your harvest!',
    particles: [],
  };
}

export function getCropStage(bed) {
  if (!bed.cropId) return -1;
  const crop = CROPS[bed.cropId];
  if (bed.age >= crop.days) return 3;
  const ratio = bed.age / crop.days;
  if (ratio >= 0.55) return 2;
  if (ratio > 0) return 1;
  return 0;
}

export function interactBed(state, idx, audio) {
  const bed = state.beds[idx];
  if (!bed) return false;

  // Harvest if ripe regardless of tool
  if (bed.cropId && getCropStage(bed) === 3) {
    const crop = CROPS[bed.cropId];
    state.harvest[bed.cropId] += 1;
    state.gold += crop.sellValue;
    bed.cropId = null;
    bed.age = 0;
    bed.fertility = Math.max(0.7, +(bed.fertility - 0.05).toFixed(2));
    state.toast = `Harvested ${crop.name} (+${crop.sellValue}g)!`;
    audio?.playHarvest();
    return true;
  }

  if (state.tool === 'water') {
    if (state.waterCan <= 0) {
      state.waterCan = state.maxWaterCan;
      state.toast = 'Refilled watering can at the well!';
      audio?.playWater();
      return true;
    }
    if (bed.moisture < 2) {
      bed.moisture = 2;
      state.waterCan -= 1;
      state.toast = 'Watered bed (moisture lasts 2 days).';
      audio?.playWater();
      return true;
    }
    return false;
  }

  if (state.tool === 'seed') {
    if (bed.cropId !== null) return false;
    const id = state.selectedSeed;
    if (state.seeds[id] <= 0) {
      const cost = CROPS[id].seedCost;
      if (state.gold < cost) {
        state.toast = `Need ${cost}g to buy ${CROPS[id].name} seeds.`;
        return false;
      }
      state.gold -= cost;
      state.seeds[id] += 1;
    }
    state.seeds[id] -= 1;
    bed.cropId = id;
    bed.age = 0;
    state.toast = `Planted ${CROPS[id].name} (${CROPS[id].short} to mature).`;
    audio?.playPlant();
    return true;
  }

  return false;
}

export function buySeed(state, cropId) {
  const crop = CROPS[cropId];
  if (!crop || state.gold < crop.seedCost) {
    state.toast = `Not enough gold for ${crop?.name ?? 'seed'}.`;
    return false;
  }
  state.gold -= crop.seedCost;
  state.seeds[cropId] += 1;
  state.selectedSeed = cropId;
  state.tool = 'seed';
  state.toast = `Bought 1 ${crop.name} seed (-${crop.seedCost}g).`;
  return true;
}

export function advanceDay(state, audio) {
  if (state.day >= GRID.seasonDays) {
    state.day = 1;
    state.season = state.season === 'SPRING' ? 'SUMMER' : 'SPRING';
  } else {
    state.day += 1;
  }

  const weather = state.forecast[state.day - 1] ?? 'Sunny';
  let grown = 0;

  for (const bed of state.beds) {
    if (weather === 'Rainy') {
      bed.moisture = 2;
    }
    if (bed.cropId !== null && bed.moisture > 0) {
      const crop = CROPS[bed.cropId];
      if (bed.age < crop.days) {
        bed.age += 1;
        grown++;
      }
    }
    if (weather !== 'Rainy' && bed.moisture > 0) {
      bed.moisture -= 1;
    }
    if (bed.cropId === null && bed.fertility < 1.0) {
      bed.fertility = Math.min(1.0, +(bed.fertility + 0.1).toFixed(2));
    }
  }

  state.waterCan = state.maxWaterCan;
  state.toast = `Day ${state.day} (${weather}): ${grown} crop(s) grew!`;
  audio?.playNewDay();
}

export function getSeedOrder() {
  return CROP_ORDER;
}

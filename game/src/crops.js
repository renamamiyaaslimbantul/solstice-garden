/** Crop catalog and growth definitions for Solstice Garden. */
export const CROPS = {
  radish: {
    id: 'radish',
    name: 'Ruby Radish',
    days: 2,
    seedCost: 10,
    sellValue: 26,
    color: '#e63946',
    leafColor: '#52b788',
    short: '2d',
  },
  sunberry: {
    id: 'sunberry',
    name: 'Sunberry',
    days: 3,
    seedCost: 18,
    sellValue: 48,
    color: '#ffb703',
    leafColor: '#40916c',
    short: '3d',
  },
  moonmelon: {
    id: 'moonmelon',
    name: 'Moonmelon',
    days: 5,
    seedCost: 35,
    sellValue: 105,
    color: '#72efdd',
    leafColor: '#2d6a4f',
    short: '5d',
  },
  starbloom: {
    id: 'starbloom',
    name: 'Starbloom',
    days: 7,
    seedCost: 60,
    sellValue: 210,
    color: '#c77dff',
    leafColor: '#74c69d',
    short: '7d',
  },
};

export const CROP_ORDER = ['radish', 'sunberry', 'moonmelon', 'starbloom'];

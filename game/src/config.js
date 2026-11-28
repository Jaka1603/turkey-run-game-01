// Gobble or Be Gobbled! — tuning, palette and zones.
// One file, one job: every number the game balances on lives here so the
// other files can stay about behaviour, not magic constants.

export const VIEW = {
  width: 1280,
  height: 720,
  groundY: 628,
};

// The turkey runs right; the world scrolls left. Distances are metres,
// one metre is this many world pixels.
export const METRE = 50;
export const ESCAPE_DISTANCE = 1600;

// Dinner bell: seconds of play before Farmer Bram loses patience and
// enrages. A clean run reaches the gate in ~200 s, so the bell punishes
// dawdling, not competence.
export const DINNER_BELL_SECONDS = 240;

export const TURKEY = {
  // The turkey sits right of centre on screen, so Farmer Bram — about
  // 300 px behind it — stays visible instead of running off the left edge.
  startX: 500,
  width: 64,
  height: 72,
  runAccel: 2600,
  maxRun: 420,
  backSpeed: 180,
  jumpSpeed: 880,
  // A second flap mid-air: the answer to two hazards arriving together.
  // Weaker than the first jump, so it extends a jump rather than replacing it.
  flapSpeed: 720,
  gravity: 2600,
  slideTime: 0.55,
  hideTime: 2.2,
};

export const FARMER = {
  width: 78,
  height: 118,
  catchGap: 46,
  // Speed is rubber-banded to the gap in farmer.js (farmerSpeed): Bram
  // matches the turkey's top speed at the zone's even gap and runs harder
  // the further behind he is. A hit surges him forward; corn costs him a
  // step.
  enrageBonus: 130,
  hitGain: 70,
  cornLoss: 6,
  goldenCornLoss: 40,
  throwEvery: 3.4,
  throwEveryKitchen: 4.0,
  searchTime: 2.4,
};

export const LIVES = 3;
export const SCORE_CORN = 10;
export const SCORE_GOLDEN_CORN = 50;
export const SCORE_METRE = 1;

// Zones: name, distance span, and the look that makes each one read
// differently in a still frame.
export const ZONES = [
  {
    key: 'farmyard',
    name: 'FARMYARD',
    from: 0,
    to: 500,
    skyTop: '#ffd9a0',
    skyMid: '#f4845f',
    skyLow: '#c96f4a',
    ground: '#8a5a2b',
    groundDark: '#6b4226',
    grass: '#7a8b3d',
    accent: '#e07830',
  },
  {
    key: 'cornfield',
    name: 'CORNFIELD',
    from: 500,
    to: 1100,
    skyTop: '#ffe3a3',
    skyMid: '#f2a65a',
    skyLow: '#b85c38',
    ground: '#7d5a28',
    groundDark: '#5d421e',
    grass: '#5a6b3f',
    accent: '#d9a441',
  },
  {
    key: 'kitchen',
    name: 'THE KITCHEN',
    from: 1100,
    to: 1600,
    skyTop: '#3a1f16',
    skyMid: '#6b2f1d',
    skyLow: '#8a3b22',
    ground: '#4a2c1c',
    groundDark: '#33200f',
    grass: '#7a3b2e',
    accent: '#ff7a1a',
  },
];

// Autumn palette, enforced everywhere: no colour outside this table is
// drawn as a fill, so the art direction stays coherent.
export const PALETTE = {
  turkeyBody: '#7a4a21',
  turkeyDark: '#5d3517',
  turkeyFeatherOrange: '#e07830',
  turkeyFeatherRed: '#b03a2e',
  turkeyFeatherGold: '#f2a93b',
  turkeyHead: '#c94f43',
  turkeyWattle: '#a83226',
  turkeyBeak: '#f2c14e',
  turkeyLeg: '#e8a33d',
  farmerShirt: '#b03a2e',
  farmerShirtDark: '#8a2a20',
  farmerOveralls: '#3b5b8c',
  farmerOverallsDark: '#2c4568',
  farmerSkin: '#e8b88a',
  farmerHat: '#e8c86a',
  farmerHatBand: '#8a5a2b',
  farmerBeard: '#e8e0d0',
  farmerBoot: '#4a2c1c',
  knifeBlade: '#e8ecf0',
  knifeHandle: '#6b4226',
  ovenBody: '#3d3d46',
  ovenGlow: '#ff7a1a',
  ovenFire: '#ffc93b',
  cornKernel: '#f2c14e',
  cornHusk: '#7a8b3d',
  pumpkin: '#e07830',
  pumpkinDark: '#b85c22',
  hay: '#d9a441',
  hayDark: '#a87c2e',
  fence: '#8a5a2b',
  fenceDark: '#6b4226',
  mud: '#5d3a1e',
  leafOrange: '#e07830',
  leafRed: '#b03a2e',
  leafGold: '#f2a93b',
  hudPanel: 'rgba(43, 26, 18, 0.72)',
  hudText: '#ffe9c9',
  hudDanger: '#ff5a3c',
  titleCream: '#fff3d6',
};

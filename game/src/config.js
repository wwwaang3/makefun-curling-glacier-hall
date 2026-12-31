export const SHEET = {
  width: 5.6,
  halfWidth: 2.8,
  length: 30.0,
  nearBoardZ: 14.8,
  farBoardZ: -14.8,
  hackZ: 12.1,
  releaseZ: 9.8,
  nearHogZ: 7.4,
  farHogZ: -4.5,
  teeZ: -10.5,
  backZ: -12.68,
  houseOuterR: 2.08,
  houseEightR: 1.44,
  houseFourR: 0.80,
  houseButtonR: 0.25,
  pinR: 0.055,
  boardHeight: 0.34,
};

export const STONE = {
  radius: 0.225,
  bodyHeight: 0.195,
  totalHeight: 0.305,
  mass: 19.96,
  restitution: 0.90,
  collisionSpinTransfer: 0.22,
};

export const PHYSICS = {
  fixedDt: 1 / 120,
  baseDrag: 0.56,
  viscousDrag: 0.014,
  sweepDragReduction: 0.17,
  curlBase: 0.128,
  sweepCurlReduction: 0.56,
  curlSpeedBias: 0.72,
  curlSpeedSlope: 0.44,
  spinVisualScale: 1.75,
  stopSpeed: 0.025,
  maxSimSeconds: 18,
  heatRiseRate: 4.5,
  heatDecayRate: 2.6,
  minLaunchSpeed: 3.1,
  maxLaunchSpeed: 8.2,
  aimMaxAngle: 0.24,
  defaultAimAngle: -0.052,
  defaultWeight: 0.365,
};

export const WEIGHT_PRESETS = [
  { id: 'guard', label: 'GUARD', speed: 4.35, weight: 0.245 },
  { id: 'draw', label: 'DRAW', speed: 4.96, weight: 0.365 },
  { id: 'freeze', label: 'BACK 8', speed: 5.10, weight: 0.392 },
  { id: 'takeout', label: 'TAKEOUT', speed: 6.75, weight: 0.715 },
  { id: 'peel', label: 'PEEL', speed: 7.70, weight: 0.902 },
];

export const MATCH = {
  totalEnds: 4,
  stonesPerTeam: 5,
  freeGuardLimit: 2,
  teams: {
    crimson: {
      id: 'crimson',
      name: 'CRIMSON',
      short: 'CRM',
      label: 'Glacier Red',
      primary: '#d62f2f',
      accent: '#ff6b6b',
      handleHex: 0xd62f2f,
      ringHex: 0xff5a5a,
    },
    gold: {
      id: 'gold',
      name: 'GOLD',
      short: 'GLD',
      label: 'Nordic Gold',
      primary: '#eab308',
      accent: '#fde047',
      handleHex: 0xeab308,
      ringHex: 0xfacc15,
    },
  },
};

export const PALETTE = {
  skyTop: '#0b1e36',
  skyHorizon: '#31577a',
  apronHex: 0x16324f,
  iceOuterHex: 0xddebf5,
  iceBase: '#eff6fc',
  ringBlue: '#185fa5',
  ringWhite: '#f5f9fd',
  ringRed: '#c92a2a',
  lineBlue: '#1c5d99',
  lineRed: '#b83232',
  timberHex: 0x8f5d32,
  timberDarkHex: 0x5c3a1f,
  steelHex: 0x94a3b8,
  glassTint: 0xd8eeff,
  crowdColors: [0x1e293b, 0x334155, 0x7f1d1d, 0x1e3a8a, 0x78350f, 0x0f766e, 0x475569],
};

export const CAMERAS = {
  delivery: {
    id: 'delivery',
    label: 'DELIVERY',
    position: [1.14, 2.22, 13.88],
    target: [-0.08, 0.22, -2.4],
    fov: 46,
  },
  sweep: {
    id: 'sweep',
    label: 'SWEEP',
    position: [2.75, 2.82, -2.55],
    target: [-0.12, 0.14, -8.35],
    fov: 44,
  },
  overhead: {
    id: 'overhead',
    label: 'OVERHEAD',
    position: [0.0, 12.6, -2.1],
    target: [0.0, 0.0, -8.3],
    fov: 44,
  },
  score: {
    id: 'score',
    label: 'HOUSE',
    position: [0.0, 8.2, -7.8],
    target: [0.0, 0.0, -10.5],
    fov: 40,
  },
};

export function weightToSpeed(weight) {
  const clamped = Math.max(0, Math.min(1, weight));
  return PHYSICS.minLaunchSpeed + clamped * (PHYSICS.maxLaunchSpeed - PHYSICS.minLaunchSpeed);
}

export function speedToWeight(speed) {
  const raw = (speed - PHYSICS.minLaunchSpeed) / (PHYSICS.maxLaunchSpeed - PHYSICS.minLaunchSpeed);
  return Math.max(0, Math.min(1, raw));
}

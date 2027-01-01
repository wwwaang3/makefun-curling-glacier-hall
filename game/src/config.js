export const SHEET = {
  width: 5.6, halfWidth: 2.8, length: 30.0,
  nearBoardZ: 14.8, farBoardZ: -14.8, hackZ: 12.1, releaseZ: 9.8,
  nearHogZ: 7.4, farHogZ: -4.5, teeZ: -10.5, backZ: -12.68,
  houseOuterR: 2.08, houseEightR: 1.44, houseFourR: 0.80, houseButtonR: 0.25,
  pinR: 0.055, boardHeight: 0.34,
};

export const STONE = {
  radius: 0.225, bodyHeight: 0.195, totalHeight: 0.305,
  mass: 19.96, restitution: 0.90, collisionSpinTransfer: 0.22,
};

export const PHYSICS = {
  fixedDt: 1 / 120, baseDrag: 0.56, viscousDrag: 0.014,
  sweepDragReduction: 0.17, curlBase: 0.128, sweepCurlReduction: 0.56,
  steerLateralAccel: 0.036, steerBiasDrag: 0.15, steerOffWeight: 0.38, steerOnWeight: 1.26,
  wearDragReduction: 0.085, wearCurlBoost: 0.24, wearTrackPull: 0.022,
  curlSpeedBias: 0.72, curlSpeedSlope: 0.44, spinVisualScale: 1.75,
  stopSpeed: 0.025, maxSimSeconds: 18, heatRiseRate: 4.5, heatDecayRate: 2.6,
  minLaunchSpeed: 3.1, maxLaunchSpeed: 8.2, aimMaxAngle: 0.24,
  defaultAimAngle: -0.052, defaultWeight: 0.365,
};

export const WEIGHT_PRESETS = [
  { id: 'guard', label: 'GUARD', speed: 4.35, weight: 0.245 },
  { id: 'draw', label: 'DRAW', speed: 4.96, weight: 0.365 },
  { id: 'freeze', label: 'BACK 8', speed: 5.10, weight: 0.392 },
  { id: 'takeout', label: 'TAKEOUT', speed: 6.75, weight: 0.715 },
  { id: 'peel', label: 'PEEL', speed: 7.70, weight: 0.902 },
];

export const AI_PROFILES = [
  { id: 'tactician', label: 'Tactician', takeBias: 0.55, guardBias: 0.95, drawBias: 0.20, jitter: 0.004, spdJit: 0.04, sweepAgg: 0.25 },
  { id: 'aggressor', label: 'Takeout Aggressor', takeBias: 2.15, guardBias: -0.45, drawBias: -0.25, jitter: 0.005, spdJit: 0.05, sweepAgg: 0.18 },
  { id: 'builder', label: 'Guard Builder', takeBias: -0.20, guardBias: 2.35, drawBias: 0.65, jitter: 0.004, spdJit: 0.035, sweepAgg: 0.22 },
  { id: 'precision', label: 'Precision Draw', takeBias: 0.10, guardBias: 0.45, drawBias: 1.55, jitter: 0.002, spdJit: 0.022, sweepAgg: 0.15 },
];

export const MATCH = {
  totalEnds: 4, stonesPerTeam: 5, freeGuardLimit: 5,
  teams: {
    crimson: { id: 'crimson', name: 'CRIMSON', short: 'CRM', primary: '#d62f2f', accent: '#ff6b6b', handleHex: 0xd62f2f, ringHex: 0xff5a5a },
    gold: { id: 'gold', name: 'GOLD', short: 'GLD', primary: '#eab308', accent: '#fde047', handleHex: 0xeab308, ringHex: 0xfacc15 },
  },
};

export const PALETTE = {
  skyTop: '#0b1e36', skyHorizon: '#31577a', apronHex: 0x16324f, iceOuterHex: 0xddebf5,
  iceBase: '#eff6fc', ringBlue: '#185fa5', ringWhite: '#f5f9fd', ringRed: '#c92a2a',
  lineBlue: '#1c5d99', lineRed: '#b83232', timberHex: 0x8f5d32, timberDarkHex: 0x5c3a1f,
  steelHex: 0x94a3b8, glassTint: 0xd8eeff,
  crowdColors: [0x1e293b, 0x334155, 0x7f1d1d, 0x1e3a8a, 0x78350f, 0x0f766e, 0x475569],
};

export const CAMERAS = {
  delivery: { id: 'delivery', label: 'DELIVERY', position: [1.46, 2.94, 14.52], target: [-0.05, 0.10, 1.4], fov: 50 },
  sweep: { id: 'sweep', label: 'SWEEP', position: [2.98, 3.22, -2.35], target: [-0.14, 0.62, -8.65], fov: 46 },
  overhead: { id: 'overhead', label: 'OVERHEAD', position: [0.0, 12.2, -1.85], target: [0.0, 0.0, -8.2], fov: 44 },
  score: { id: 'score', label: 'HOUSE', position: [0.0, 8.65, -7.25], target: [0.0, 0.0, -10.55], fov: 40 },
};

export function weightToSpeed(w) {
  return PHYSICS.minLaunchSpeed + Math.max(0, Math.min(1, w)) * (PHYSICS.maxLaunchSpeed - PHYSICS.minLaunchSpeed);
}

export function speedToWeight(spd) {
  return Math.max(0, Math.min(1, (spd - PHYSICS.minLaunchSpeed) / (PHYSICS.maxLaunchSpeed - PHYSICS.minLaunchSpeed)));
}

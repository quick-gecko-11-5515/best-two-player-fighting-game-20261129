// Core arena geometry, physics, round rules, and combat tuning constants for ECHO ARENA v2.

export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;
export const FLOOR_Y = 602;
export const STAGE_LEFT = 86;
export const STAGE_RIGHT = 1194;

export const FIXED_DT = 1 / 60;
export const ROUND_TIME_SECONDS = 60;
export const ROUNDS_TO_WIN = 2;

export const GRAVITY = 2350;
export const AIR_FRICTION = 0.96;
export const GROUND_FRICTION = 0.78;
export const PUSHBOX_SEPARATION = 0.52;

export const DASH_DOUBLE_TAP_MS = 230;
export const INPUT_BUFFER_FRAMES = 8;

export const METER_MAX = 100;
export const METER_GAIN_HIT = 11;
export const METER_GAIN_HURT = 8;
export const METER_GAIN_BLOCK = 10;
export const METER_GAIN_WHIFF = 2;

export const CHIP_DAMAGE_RATIO = 0.16;
export const COMBO_SCALING_STEP = 0.12;
export const COMBO_SCALING_FLOOR = 0.45;

export const HITSTOP_LIGHT = 4;
export const HITSTOP_MEDIUM = 6;
export const HITSTOP_HEAVY = 9;
export const HITSTOP_KO = 28;

export const KO_SLOWMO_FRAMES = 54;
export const KO_SLOWMO_SCALE = 0.24;
export const ROUND_INTRO_FRAMES = 96;
export const ROUND_END_FRAMES = 140;

export const HUD_COLORS = {
  p1HealthTop: '#ff9642',
  p1HealthBottom: '#e0421c',
  p2HealthTop: '#4ee6d4',
  p2HealthBottom: '#1c96a8',
  drainBar: '#ffe784',
  healthBg: '#151220',
  meterReady: '#ffd659',
  meterCharge: '#4ecbff',
  meterMax: '#ff6ae6',
  timerText: '#fff8e8',
  pipActive: '#ffd447',
  pipEmpty: '#2d293e',
};

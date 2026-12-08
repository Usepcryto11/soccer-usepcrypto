// Tarkam Cup configuration: canvas, pitch, teams, formations and match rules.
// Every number the game tunes lives here so a balance change is one edit.

export const CANVAS_W = 1280;
export const CANVAS_H = 800;

export const HUD_H = 64;

// The pitch, in canvas pixels. Goals sit on its left and right edges.
export const PITCH = { x: 48, y: 100, w: 1184, h: 600 };
export const GOAL_MOUTH = 150; // height of the goal opening, centred on the pitch
export const GOAL_DEPTH = 30; // how far the net sticks out past the line

// A Tarkam final is short and sharp: two minutes, sudden-death feel.
export const MATCH_SECONDS = 120;

// Two village teams. Merdeka attacks the right-hand goal; Seroja the left.
export const TEAMS = [
  {
    id: 'merdeka',
    name: 'Kampung Merdeka',
    short: 'MER',
    color: '#e63946',
    dark: '#8f1d27',
    trim: '#ffd166',
    attackDir: 1, // +x: shoots at the right goal
  },
  {
    id: 'seroja',
    name: 'Kampung Seroja',
    short: 'SER',
    color: '#2a6fdb',
    dark: '#173f7d',
    trim: '#ffffff',
    attackDir: -1, // -x: shoots at the left goal
  },
];

// 5-a-side formation, as fractions of the pitch (x from the team's own goal,
// y from the top). The away team mirrors x.
export const FORMATION = [
  { role: 'GK', num: 1, x: 0.05, y: 0.5 },
  { role: 'DF', num: 2, x: 0.24, y: 0.26 },
  { role: 'DF', num: 3, x: 0.24, y: 0.74 },
  { role: 'MF', num: 4, x: 0.44, y: 0.5 },
  { role: 'FW', num: 5, x: 0.6, y: 0.5 },
];

export const PLAYER_R = 14;
export const BALL_R = 8;

// Movement, in pixels per second at 60 fps.
export const WALK_SPEED = 235;
export const SPRINT_SPEED = 330;
export const AI_SPEED = 215;
export const GK_SPEED = 260;

export const STAMINA_MAX = 100;
export const STAMINA_DRAIN = 34; // per second of sprinting
export const STAMINA_REGEN = 16; // per second while not sprinting

// Kicks, in pixels per second of ball speed.
export const SHOT_POWER = 780;
export const PASS_POWER = 520;
export const DRIBBLE_PUSH = 0.55; // how much of a carrier's speed the ball keeps

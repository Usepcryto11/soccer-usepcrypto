// Tarkam Cup boot: canvas, input, match, renderer and the fixed-step loop.
// Also the screenshot presets (?shot=kickoff|action|goal|fulltime) and the
// debug handle window.__game that the play-test drives.

import { CANVAS_H, CANVAS_W, MATCH_SECONDS, PITCH } from './config.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { Match } from './match.js';
import { Renderer } from './render.js';
import { kickToward } from './physics.js';

const canvas = document.getElementById('game');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;
const statusEl = document.getElementById('status');

const sound = new SoundBank();
const input = new Input(canvas);
const match = new Match(sound);
const renderer = new Renderer(canvas);

let lastStatus = '';
function announce() {
  const line = match.statusLine();
  if (line !== lastStatus) {
    lastStatus = line;
    statusEl.textContent = line;
  }
}

// --- screenshot presets -------------------------------------------------
// A preset jumps the match to a photogenic state so each screenshot shows
// the game at its best: kick-off, open play, a goal, the full-time result.
function applyShotPreset() {
  const shot = new URLSearchParams(window.location.search).get('shot');
  if (!shot) return;
  if (shot === 'kickoff') {
    match.startMatch();
    match.timeLeft = MATCH_SECONDS - 5;
    // Nudge the ball to the Merdeka striker so the cover shows a live play.
    const fw = match.players.find((p) => p.teamIndex === 0 && p.role === 'FW');
    match.ball.x = fw.x + 22;
    match.ball.y = fw.y;
  } else if (shot === 'action') {
    match.startMatch();
    match.score = [1, 0];
    match.timeLeft = MATCH_SECONDS - 48;
    // Merdeka's striker dribbles into the Seroja box; a defender closes in.
    const fw = match.players.find((p) => p.teamIndex === 0 && p.role === 'FW');
    fw.x = PITCH.x + PITCH.w - 300;
    fw.y = PITCH.y + PITCH.h / 2 - 40;
    match.ball.x = fw.x + 24;
    match.ball.y = fw.y + 6;
    match.ball.vx = 120;
    const df = match.players.find((p) => p.teamIndex === 1 && p.role === 'DF');
    df.x = fw.x + 90;
    df.y = fw.y + 50;
    match.pickControlled();
  } else if (shot === 'goal') {
    match.startMatch();
    match.score = [1, 0];
    match.timeLeft = MATCH_SECONDS - 73;
    match.ball.x = PITCH.x + PITCH.w - 6;
    match.ball.y = PITCH.y + PITCH.h / 2 - 20;
    match.ball.vx = 220;
    match.goalScorer = 0;
    match.phase = 'goal';
    match.goalTimer = 5.0; // long enough that a screenshot still catches the banner
    match.crowdExcitement = 1;
  } else if (shot === 'fulltime') {
    match.startMatch();
    match.score = [2, 1];
    match.timeLeft = 0;
    match.stats.shots = [7, 5];
    match.stats.passes = [14, 11];
    match.possession = [68, 52];
    match.endMatch();
  }
}

// --- debug handle for the play-test --------------------------------------
window.__game = {
  status() {
    return [
      `phase=${match.phase}`,
      `score=${match.score[0]}-${match.score[1]}`,
      `clock=${match.clockText()}`,
      `ball=(${Math.round(match.ball.x)},${Math.round(match.ball.y)})`,
      `controlled=${match.controlled ? match.controlled.role + match.controlled.num : 'none'}`,
      `stamina=${Math.round(match.controlled?.stamina ?? 0)}`,
    ].join(' ');
  },
  phase: () => match.phase,
  start: () => match.startMatch(),
  // Hold a movement key for one step, as a player would.
  move(dir) {
    const key = { up: 'w', down: 's', left: 'a', right: 'd' }[dir];
    if (key) input.keys.add(key);
    setTimeout(() => input.keys.delete(key), 120);
  },
  shoot() {
    input.keys.add(' ');
    setTimeout(() => input.keys.delete(' '), 120);
  },
  // Drive the ball straight at a point, for the play-test's goal check.
  kick(x, y, power) {
    kickToward(match.ball, x, y, power);
  },
  passTo(x, y) {
    input.clickQueue.push({ x, y });
  },
  forceGoal(teamIndex) {
    match.onGoal(teamIndex);
  },
  setTimeLeft(seconds) {
    match.timeLeft = seconds;
  },
  setScore(a, b) {
    match.score = [a, b];
  },
  teleportBall(x, y) {
    match.ball.x = x;
    match.ball.y = y;
    match.ball.vx = 0;
    match.ball.vy = 0;
  },
};

applyShotPreset();

// --- fixed-step loop -------------------------------------------------------
let last = performance.now();
let acc = 0;
const STEP = 1 / 60;

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  acc += dt;
  while (acc >= STEP) {
    match.update(STEP, input);
    acc -= STEP;
  }
  renderer.draw(match);
  announce();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

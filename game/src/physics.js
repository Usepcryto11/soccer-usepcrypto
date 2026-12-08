// Ball physics for Tarkam Cup: friction, wall bounces, player contact,
// kicks, and goal-line detection. Pure functions over plain objects, so the
// match can step them at a fixed rate.

import { BALL_R, GOAL_MOUTH, PITCH, PLAYER_R, SHOT_POWER } from './config.js';

const GOAL_TOP = PITCH.y + (PITCH.h - GOAL_MOUTH) / 2;
const GOAL_BOTTOM = GOAL_TOP + GOAL_MOUTH;

export function inGoalMouth(y) {
  return y > GOAL_TOP && y < GOAL_BOTTOM;
}

// One fixed step of ball motion. Returns 'merdeka' | 'seroja' | null when the
// ball crosses a goal line inside the mouth — the team that scored.
export function stepBall(ball, dt) {
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  // Rolling friction, frame-rate independent.
  const drag = Math.pow(0.35, dt);
  ball.vx *= drag;
  ball.vy *= drag;
  if (Math.hypot(ball.vx, ball.vy) < 4) {
    ball.vx = 0;
    ball.vy = 0;
  }

  // Top and bottom walls always bounce.
  if (ball.y < PITCH.y + BALL_R) {
    ball.y = PITCH.y + BALL_R;
    ball.vy = Math.abs(ball.vy) * 0.72;
  }
  if (ball.y > PITCH.y + PITCH.h - BALL_R) {
    ball.y = PITCH.y + PITCH.h - BALL_R;
    ball.vy = -Math.abs(ball.vy) * 0.72;
  }

  // Goal lines: inside the mouth the ball flies into the net (a goal);
  // outside it the line is a wall.
  if (ball.x < PITCH.x + BALL_R) {
    if (inGoalMouth(ball.y)) return 'seroja'; // Seroja attacks the left goal
    ball.x = PITCH.x + BALL_R;
    ball.vx = Math.abs(ball.vx) * 0.72;
  }
  if (ball.x > PITCH.x + PITCH.w - BALL_R) {
    if (inGoalMouth(ball.y)) return 'merdeka'; // Merdeka attacks the right goal
    ball.x = PITCH.x + PITCH.w - BALL_R;
    ball.vx = -Math.abs(ball.vx) * 0.72;
  }
  return null;
}

// Push the ball out of a player and hand it some of the player's momentum,
// so dribbling works: run into the ball and it travels with you.
export function collidePlayerBall(player, ball) {
  const dx = ball.x - player.x;
  const dy = ball.y - player.y;
  const d = Math.hypot(dx, dy);
  const min = PLAYER_R + BALL_R;
  if (d === 0 || d >= min) return false;
  const nx = dx / d;
  const ny = dy / d;
  ball.x = player.x + nx * min;
  ball.y = player.y + ny * min;
  const push = Math.hypot(player.vx, player.vy);
  if (push > 20) {
    ball.vx += nx * push * 0.9;
    ball.vy += ny * push * 0.9;
  }
  return true;
}

// A kick straight at a point, with the given power.
export function kickToward(ball, tx, ty, power) {
  const dx = tx - ball.x;
  const dy = ty - ball.y;
  const d = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / d) * power;
  ball.vy = (dy / d) * power;
}

// A shot lifts: the render layer reads ball.z for the ball's shadow and arc.
export function shootAtGoal(ball, attackDir) {
  const goalX = attackDir > 0 ? PITCH.x + PITCH.w : PITCH.x;
  // Aim slightly inside a post, with a little error, like a real striker.
  const aimY = PITCH.y + PITCH.h / 2 + (Math.random() * 2 - 1) * (GOAL_MOUTH / 2 - 22);
  kickToward(ball, goalX, aimY, SHOT_POWER);
  ball.z = 1;
  ball.vz = 260;
}

// Keep a player inside the pitch (goalkeepers may step a little into the net).
export function clampPlayer(player, allowGoalArea) {
  const pad = PLAYER_R;
  const minX = allowGoalArea ? PITCH.x - 18 : PITCH.x + pad;
  const maxX = allowGoalArea ? PITCH.x + PITCH.w + 18 : PITCH.x + PITCH.w - pad;
  player.x = Math.max(minX, Math.min(maxX, player.x));
  player.y = Math.max(PITCH.y + pad, Math.min(PITCH.y + PITCH.h - pad, player.y));
}

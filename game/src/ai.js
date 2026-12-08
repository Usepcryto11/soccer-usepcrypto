// Opponent and teammate AI for Tarkam Cup: pressing, marking, support runs,
// shooting decisions and goalkeeping. Every AI player moves toward a target
// point each frame; the match then steps them with the same physics as the
// controlled player, so the two sides play by the same rules.

import {
  AI_SPEED,
  GK_SPEED,
  GOAL_MOUTH,
  PASS_POWER,
  PITCH,
} from './config.js';
import { clampPlayer, kickToward, shootAtGoal } from './physics.js';

function moveToward(player, tx, ty, speed, dt) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) {
    player.vx = 0;
    player.vy = 0;
    return;
  }
  const s = Math.min(speed, (d / dt) * 0.9);
  player.vx = (dx / d) * s;
  player.vy = (dy / d) * s;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
}

function nearestToBall(players, ball) {
  let best = null;
  let bestD = Infinity;
  for (const p of players) {
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return { player: best, dist: bestD };
}

// Where a player stands when the ball is elsewhere: their formation spot,
// shifted toward the ball so the team keeps its shape while it presses.
function supportSpot(player, ball) {
  const shift = 0.28;
  const tx = player.homeX + (ball.x - player.homeX) * shift;
  const ty = player.homeY + (ball.y - player.homeY) * shift;
  return { x: tx, y: ty };
}

// A goalkeeper holds the line, tracks the ball's height, and rushes out when
// the ball comes close. Returns true when it touched the ball this frame.
function updateGoalkeeper(gk, ball, dt) {
  const ownGoalX = gk.team.attackDir > 0 ? PITCH.x : PITCH.x + PITCH.w;
  const lineX = ownGoalX + (gk.team.attackDir > 0 ? 26 : -26);
  const ballDist = Math.hypot(ball.x - gk.x, ball.y - gk.y);
  if (ballDist < 150) {
    // Rush and smother: dive at the ball.
    moveToward(gk, ball.x, ball.y, GK_SPEED * 1.25, dt);
  } else {
    const trackY = Math.max(
      PITCH.y + PITCH.h / 2 - GOAL_MOUTH / 2 + 12,
      Math.min(PITCH.y + PITCH.h / 2 + GOAL_MOUTH / 2 - 12, ball.y),
    );
    moveToward(gk, lineX, trackY, GK_SPEED, dt);
  }
  clampPlayer(gk, true);
}

// One AI decision per frame: when an AI player reaches the ball it either
// shoots (close to goal, with a striker's nerve), passes (a teammate is
// better placed), or dribbles toward goal.
function aiWithBall(player, match, dt) {
  const { ball } = match;
  const dist = Math.hypot(player.x - ball.x, player.y - ball.y);
  if (dist > 30) return;

  const goalX = player.team.attackDir > 0 ? PITCH.x + PITCH.w : PITCH.x;
  const goalDist = Math.abs(goalX - ball.x);
  const inRange = goalDist < 340 && Math.abs(ball.y - (PITCH.y + PITCH.h / 2)) < 190;

  if (inRange && Math.random() < 0.045) {
    shootAtGoal(ball, player.team.attackDir);
    match.stats.shots[player.teamIndex] += 1;
    match.sound.kick();
    return;
  }
  if (Math.random() < 0.012) {
    // Pick a teammate upfield and pass.
    const mates = match.players.filter(
      (p) => p.team === player.team && p !== player && p.role !== 'GK',
    );
    const target = mates[Math.floor(Math.random() * mates.length)];
    if (target) {
      kickToward(ball, target.x, target.y, PASS_POWER);
      match.sound.kick();
    }
    return;
  }
  // Dribble: carry the ball toward the goal.
  const aimX = goalX;
  const aimY = PITCH.y + PITCH.h / 2 + (Math.random() * 2 - 1) * 60;
  moveToward(player, aimX, aimY, AI_SPEED * 0.92, dt);
}

// Step every player the human does not control.
export function updateAI(match, dt) {
  const { ball, players } = match;
  for (const player of players) {
    if (player.controlled) continue;
    if (player.role === 'GK') {
      updateGoalkeeper(player, ball, dt);
      continue;
    }
    const mates = players.filter((p) => p.team === player.team && p.role !== 'GK');
    const { player: chaser } = nearestToBall(mates, ball);
    const myTeamHasBall = nearestToBall(players, ball).player.team === player.team;

    if (player === chaser) {
      if (myTeamHasBall) {
        aiWithBall(player, match, dt);
        // If it did not shoot or pass, aiWithBall already moved the player.
        if (Math.hypot(player.x - ball.x, player.y - ball.y) > 30) {
          moveToward(player, ball.x, ball.y, AI_SPEED, dt);
        }
      } else {
        // Press: chase the ball carrier.
        moveToward(player, ball.x, ball.y, AI_SPEED, dt);
      }
    } else {
      // Support: hold shape, shifted toward the play.
      const spot = supportSpot(player, ball);
      const speed = myTeamHasBall ? AI_SPEED * 0.8 : AI_SPEED * 0.65;
      moveToward(player, spot.x, spot.y, speed, dt);
    }
    clampPlayer(player, false);
  }
}

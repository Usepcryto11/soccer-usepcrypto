// Match state for Tarkam Cup: the clock, the score, kick-offs, goals and
// full time. The match owns the players and the ball; the renderer and the
// AI only read it.

import {
  BALL_R,
  FORMATION,
  MATCH_SECONDS,
  PASS_POWER,
  PITCH,
  PLAYER_R,
  SHOT_POWER,
  SPRINT_SPEED,
  STAMINA_DRAIN,
  STAMINA_MAX,
  STAMINA_REGEN,
  TEAMS,
  WALK_SPEED,
} from './config.js';
import { clampPlayer, collidePlayerBall, kickToward, shootAtGoal, stepBall } from './physics.js';
import { updateAI } from './ai.js';

export class Match {
  constructor(sound) {
    this.sound = sound;
    this.phase = 'title'; // title | playing | goal | paused | fulltime
    this.score = [0, 0];
    this.timeLeft = MATCH_SECONDS;
    this.goalTimer = 0;
    this.goalScorer = -1;
    this.crowdExcitement = 0.25;
    this.possession = [0, 0];
    this.stats = { shots: [0, 0], passes: [0, 0] };
    this.players = [];
    this.ball = { x: 0, y: 0, vx: 0, vy: 0, z: 0, vz: 0 };
    this.controlled = null;
    this.resetPositions(0);
  }

  // Put both teams on their formation spots; `kickoffTeam` (0 Merdeka, 1
  // Seroja) takes the ball at the centre spot.
  resetPositions(kickoffTeam) {
    this.players = [];
    TEAMS.forEach((team, teamIndex) => {
      FORMATION.forEach((slot) => {
        const fx = team.attackDir > 0 ? slot.x : 1 - slot.x;
        const x = PITCH.x + fx * PITCH.w;
        const y = PITCH.y + slot.y * PITCH.h;
        this.players.push({
          team,
          teamIndex,
          role: slot.role,
          num: slot.num,
          x,
          y,
          homeX: x,
          homeY: y,
          vx: 0,
          vy: 0,
          stamina: STAMINA_MAX,
          controlled: false,
        });
      });
    });
    this.ball.x = PITCH.x + PITCH.w / 2;
    this.ball.y = PITCH.y + PITCH.h / 2;
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.ball.z = 0;
    this.ball.vz = 0;
    // The kick-off team's striker starts a step behind the ball.
    const kicker = this.players.find(
      (p) => p.teamIndex === kickoffTeam && p.role === 'FW',
    );
    if (kicker) {
      kicker.x = this.ball.x - TEAMS[kickoffTeam].attackDir * 26;
      kicker.y = this.ball.y;
    }
    this.pickControlled();
  }

  // The human plays the Merdeka outfielder nearest the ball. The
  // goalkeeper is never handed over mid-save.
  pickControlled() {
    let best = null;
    let bestD = Infinity;
    for (const p of this.players) {
      if (p.teamIndex !== 0 || p.role === 'GK') continue;
      const d = Math.hypot(p.x - this.ball.x, p.y - this.ball.y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    if (this.controlled) this.controlled.controlled = false;
    this.controlled = best;
    if (best) best.controlled = true;
  }

  startMatch() {
    this.score = [0, 0];
    this.timeLeft = MATCH_SECONDS;
    this.stats = { shots: [0, 0], passes: [0, 0] };
    this.possession = [0, 0];
    this.crowdExcitement = 0.4;
    this.resetPositions(0);
    this.phase = 'playing';
    this.sound.whistle();
  }

  // The player nearest the ball on the team that owns it, for possession.
  ballOwnerTeam() {
    let best = null;
    let bestD = Infinity;
    for (const p of this.players) {
      const d = Math.hypot(p.x - this.ball.x, p.y - this.ball.y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best ? best.teamIndex : 0;
  }

  onGoal(scorerIndex) {
    this.score[scorerIndex] += 1;
    this.goalScorer = scorerIndex;
    this.phase = 'goal';
    this.goalTimer = 3.0;
    this.crowdExcitement = 1;
    this.sound.cheer();
    this.sound.whistle();
  }

  endMatch() {
    this.phase = 'fulltime';
    this.crowdExcitement = 0.8;
    this.sound.whistleLong();
  }

  // One fixed step. `input` is the shared Input; keys P/R/M/Enter are read
  // here so the match, not the loop, owns the phase changes.
  update(dt, input) {
    if (input.takeKey('m')) this.sound.toggleMute();
    if (this.phase === 'title') {
      if (input.takeKey('Enter') || input.takeClick()) this.startMatch();
      this.idleCrowd(dt);
      return;
    }
    if (this.phase === 'fulltime') {
      if (input.takeKey('r') || input.takeClick()) this.startMatch();
      this.idleCrowd(dt);
      return;
    }
    if (input.takeKey('p')) {
      this.phase = this.phase === 'paused' ? 'playing' : 'paused';
      if (this.phase === 'playing') this.sound.click();
    }
    if (this.phase === 'paused') return;
    if (input.takeKey('r')) {
      this.startMatch();
      return;
    }

    if (this.phase === 'goal') {
      this.goalTimer -= dt;
      this.crowdExcitement = Math.max(0.4, this.crowdExcitement - dt * 0.2);
      this.updateBallArc(dt);
      if (this.goalTimer <= 0) {
        this.resetPositions(1 - this.goalScorer);
        this.phase = 'playing';
      }
      return;
    }

    // --- playing ---
    this.timeLeft -= dt;
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.endMatch();
      return;
    }
    this.possession[this.ballOwnerTeam()] += dt;
    this.crowdExcitement = Math.max(
      0.2,
      this.crowdExcitement - dt * 0.08,
    );

    this.updateControlledPlayer(dt, input);
    updateAI(this, dt);
    this.pickControlled();

    for (const p of this.players) {
      collidePlayerBall(p, this.ball);
    }
    const scorer = stepBall(this.ball, dt);
    if (scorer) {
      this.onGoal(scorer === 'merdeka' ? 0 : 1);
      return;
    }
    this.updateBallArc(dt);
  }

  updateBallArc(dt) {
    // A shot rises and falls; z is only visual (shadow + size).
    if (this.ball.z > 0 || this.ball.vz !== 0) {
      this.ball.z += this.ball.vz * dt;
      this.ball.vz -= 520 * dt;
      if (this.ball.z <= 0) {
        this.ball.z = 0;
        this.ball.vz = 0;
      }
    }
  }

  idleCrowd(dt) {
    this.crowdExcitement = Math.max(0.2, this.crowdExcitement - dt * 0.05);
  }

  updateControlledPlayer(dt, input) {
    const p = this.controlled;
    if (!p) return;
    const mv = input.moveVector();
    const wantSprint = input.sprinting && mv.moving && p.stamina > 1;
    const speed = wantSprint ? SPRINT_SPEED : WALK_SPEED;
    p.vx = mv.x * speed;
    p.vy = mv.y * speed;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    clampPlayer(p, false);

    if (wantSprint) p.stamina = Math.max(0, p.stamina - STAMINA_DRAIN * dt);
    else p.stamina = Math.min(STAMINA_MAX, p.stamina + STAMINA_REGEN * dt);

    const ballDist = Math.hypot(p.x - this.ball.x, p.y - this.ball.y);
    if (ballDist < PLAYER_R + BALL_R + 12) {
      if (input.shootPressed) {
        shootAtGoal(this.ball, p.team.attackDir);
        this.stats.shots[0] += 1;
        this.sound.kick();
        input.keys.delete(' ');
      }
      const click = input.takeClick();
      if (click) {
        kickToward(this.ball, click.x, click.y, PASS_POWER);
        this.stats.passes[0] += 1;
        this.sound.kick();
      }
    } else {
      // A click away from the ball still nudges the run: the player jogs
      // toward the clicked spot, so the mouse always does something.
      const click = input.takeClick();
      if (click) {
        p.x += Math.sign(click.x - p.x) * 2;
      }
    }
  }

  clockText() {
    const total = Math.max(0, Math.ceil(this.timeLeft));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  statusLine() {
    if (this.phase === 'title') return 'Tarkam Cup final — press Enter to kick off';
    if (this.phase === 'fulltime') {
      const [a, b] = this.score;
      const winner = a === b ? 'It ends level — a replay is earned' : `${a > b ? TEAMS[0].name : TEAMS[1].name} lift the Tarkam Cup`;
      return `Full time: ${TEAMS[0].short} ${a} - ${b} ${TEAMS[1].short}. ${winner}. Press R to play again.`;
    }
    if (this.phase === 'goal') {
      return `GOAL! ${TEAMS[this.goalScorer].name} score — ${this.score[0]} - ${this.score[1]}`;
    }
    return `${TEAMS[0].short} ${this.score[0]} - ${this.score[1]} ${TEAMS[1].short}, ${this.clockText()} left`;
  }
}

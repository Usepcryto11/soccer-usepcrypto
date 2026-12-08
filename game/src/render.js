// Everything Tarkam Cup draws: the floodlit pitch, the two goals, the two
// teams, the ball, the crowd, the scoreboard and clock, and the title, goal
// and full-time overlays. Canvas 2D only, no images.

import {
  BALL_R,
  CANVAS_H,
  CANVAS_W,
  GOAL_DEPTH,
  GOAL_MOUTH,
  HUD_H,
  PITCH,
  PLAYER_R,
  STAMINA_MAX,
  TEAMS,
} from './config.js';

const GOAL_TOP = PITCH.y + (PITCH.h - GOAL_MOUTH) / 2;
const GOAL_BOTTOM = GOAL_TOP + GOAL_MOUTH;

// A fixed crowd: each spectator is a dot with a colour and a phase, so the
// stands look alive without any per-frame randomness.
function makeCrowd(count, y0, y1, seed) {
  const dots = [];
  let s = seed;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  const palette = ['#ffd166', '#f4f1de', '#e07a5f', '#81b29a', '#f2cc8f', '#e63946', '#2a6fdb'];
  for (let i = 0; i < count; i++) {
    dots.push({
      x: 20 + rand() * (CANVAS_W - 40),
      y: y0 + rand() * (y1 - y0),
      c: palette[Math.floor(rand() * palette.length)],
      ph: rand() * Math.PI * 2,
      r: 2.5 + rand() * 2,
    });
  }
  return dots;
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.topCrowd = makeCrowd(220, HUD_H + 4, PITCH.y - 6, 12345);
    this.bottomCrowd = makeCrowd(260, PITCH.y + PITCH.h + 6, CANVAS_H - 44, 98765);
    this.time = 0;
  }

  draw(match) {
    this.time += 1 / 60;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    this.drawBackdrop(ctx);
    this.drawCrowd(ctx, this.topCrowd, match.crowdExcitement);
    this.drawCrowd(ctx, this.bottomCrowd, match.crowdExcitement);
    this.drawPitch(ctx);
    this.drawGoals(ctx);
    this.drawPlayers(ctx, match);
    this.drawBall(ctx, match);
    this.drawHud(ctx, match);
    this.drawFooter(ctx);
    if (match.phase === 'title') this.drawTitle(ctx, match);
    if (match.phase === 'goal') this.drawGoalBanner(ctx, match);
    if (match.phase === 'paused') this.drawPaused(ctx);
    if (match.phase === 'fulltime') this.drawFullTime(ctx, match);
  }

  drawBackdrop(ctx) {
    // Night under floodlights: a dark green surround, lighter toward the pitch.
    const g = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    g.addColorStop(0, '#0b2e1d');
    g.addColorStop(0.5, '#123f27');
    g.addColorStop(1, '#0b2e1d');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  }

  drawCrowd(ctx, dots, excitement) {
    for (const d of dots) {
      const bounce = Math.sin(this.time * 6 + d.ph) * excitement * 5;
      ctx.fillStyle = d.c;
      ctx.beginPath();
      ctx.arc(d.x, d.y + bounce * 0.6, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawPitch(ctx) {
    // Mowing stripes.
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#2e8b57' : '#2a7f4f';
      ctx.fillRect(PITCH.x + (i * PITCH.w) / 12, PITCH.y, PITCH.w / 12, PITCH.h);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 3;
    ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
    // Halfway line and centre circle.
    ctx.beginPath();
    ctx.moveTo(PITCH.x + PITCH.w / 2, PITCH.y);
    ctx.lineTo(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 78, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    // Penalty boxes and six-yard boxes, both ends.
    for (const side of [0, 1]) {
      const x0 = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
      const dir = side === 0 ? 1 : -1;
      ctx.strokeRect(
        side === 0 ? x0 : x0 - 168,
        PITCH.y + PITCH.h / 2 - 150,
        168,
        300,
      );
      ctx.strokeRect(
        side === 0 ? x0 : x0 - 72,
        PITCH.y + PITCH.h / 2 - 78,
        72,
        156,
      );
      // Penalty spot.
      ctx.beginPath();
      ctx.arc(x0 + dir * 118, PITCH.y + PITCH.h / 2, 4, 0, Math.PI * 2);
      ctx.fill();
      // Corner arcs.
      for (const cy of [PITCH.y, PITCH.y + PITCH.h]) {
        ctx.beginPath();
        ctx.arc(x0, cy, 14, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  drawGoals(ctx) {
    // A goal is a white frame with a net, sticking out past the pitch line.
    for (const side of [0, 1]) {
      const x = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
      const out = side === 0 ? -GOAL_DEPTH : 0;
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(x + out, GOAL_TOP, GOAL_DEPTH, GOAL_MOUTH);
      // Net mesh.
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 1;
      for (let gy = GOAL_TOP; gy <= GOAL_BOTTOM; gy += 12) {
        ctx.beginPath();
        ctx.moveTo(x + out, gy);
        ctx.lineTo(x + out + GOAL_DEPTH, gy);
        ctx.stroke();
      }
      for (let gx = x + out; gx <= x + out + GOAL_DEPTH; gx += 12) {
        ctx.beginPath();
        ctx.moveTo(gx, GOAL_TOP);
        ctx.lineTo(gx, GOAL_BOTTOM);
        ctx.stroke();
      }
      // Posts and crossbar.
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x, GOAL_TOP);
      ctx.lineTo(x + out, GOAL_TOP);
      ctx.lineTo(x + out, GOAL_BOTTOM);
      ctx.lineTo(x, GOAL_BOTTOM);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x, GOAL_TOP, 5, 0, Math.PI * 2);
      ctx.arc(x, GOAL_BOTTOM, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawPlayers(ctx, match) {
    for (const p of match.players) {
      // Shadow.
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + PLAYER_R * 0.85, PLAYER_R * 0.9, PLAYER_R * 0.35, 0, 0, Math.PI * 2);
      ctx.fill();
      // Shirt.
      ctx.fillStyle = p.team.color;
      ctx.strokeStyle = p.team.dark;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, PLAYER_R, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Number.
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(p.num), p.x, p.y + 0.5);
      // The controlled player gets a gold ring, a name tag and a stamina bar.
      if (p.controlled && match.phase === 'playing') {
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, PLAYER_R + 5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#ffd166';
        ctx.font = 'bold 11px system-ui, sans-serif';
        ctx.fillText('YOU', p.x, p.y - PLAYER_R - 12);
        const bw = 34;
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.fillRect(p.x - bw / 2, p.y + PLAYER_R + 6, bw, 5);
        ctx.fillStyle = p.stamina > 30 ? '#7bd88a' : '#ff9f43';
        ctx.fillRect(p.x - bw / 2, p.y + PLAYER_R + 6, (bw * p.stamina) / STAMINA_MAX, 5);
      }
      // Goalkeepers wear gloves: a white cuff.
      if (p.role === 'GK') {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, PLAYER_R - 4, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  drawBall(ctx, match) {
    const b = match.ball;
    // Shadow stays on the grass; the ball lifts with z on a shot.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(b.x, b.y + BALL_R * 0.9, BALL_R, BALL_R * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    const lift = b.z ? Math.min(26, b.z * 0.12) : 0;
    const by = b.y - lift;
    // Motion trail when it travels.
    const speed = Math.hypot(b.vx, b.vy);
    if (speed > 260) {
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(b.x - (b.vx / speed) * 26, by - (b.vy / speed) * 26);
      ctx.lineTo(b.x, by);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#1a1a1a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(b.x, by, BALL_R, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Pentagon spots, so the ball reads at speed.
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(b.x, by, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(b.x - 5, by - 3, 1.8, 0, Math.PI * 2);
    ctx.arc(b.x + 5, by + 3, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  drawHud(ctx, match) {
    // Scoreboard bar.
    ctx.fillStyle = '#0d1f16';
    ctx.fillRect(0, 0, CANVAS_W, HUD_H);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(0, HUD_H - 3, CANVAS_W, 3);
    ctx.textBaseline = 'middle';
    // Title, left.
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('🏆 TARKAM CUP', 20, HUD_H / 2 - 10);
    ctx.fillStyle = '#9fd8b4';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('Final Antar Kampung', 20, HUD_H / 2 + 13);
    // Scoreboard, centre: MER 0 - 0 SER and the clock.
    const cx = CANVAS_W / 2;
    ctx.textAlign = 'center';
    ctx.fillStyle = TEAMS[0].color;
    ctx.fillRect(cx - 218, 12, 26, 18);
    ctx.fillStyle = TEAMS[1].color;
    ctx.fillRect(cx + 192, 12, 26, 18);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText(`${TEAMS[0].short}  ${match.score[0]} - ${match.score[1]}  ${TEAMS[1].short}`, cx, 22);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText(`⏱ ${match.clockText()}`, cx, 47);
    // Phase label, right.
    ctx.textAlign = 'right';
    ctx.fillStyle = '#cfe8d8';
    ctx.font = 'bold 14px system-ui, sans-serif';
    const phaseLabel =
      match.phase === 'title'
        ? 'KICK-OFF'
        : match.phase === 'fulltime'
          ? 'FULL TIME'
          : match.phase === 'goal'
            ? 'GOAL!'
            : match.phase === 'paused'
              ? 'PAUSED'
              : '1ST HALF';
    ctx.fillText(phaseLabel, CANVAS_W - 20, HUD_H / 2);
  }

  drawFooter(ctx) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, CANVAS_H - 34, CANVAS_W, 34);
    ctx.fillStyle = '#cfe8d8';
    ctx.font = '13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      'WASD / arrows move  ·  SPACE shoot  ·  CLICK pass  ·  SHIFT sprint  ·  P pause  ·  R restart  ·  M sound',
      CANVAS_W / 2,
      CANVAS_H - 17,
    );
  }

  drawOverlayPanel(ctx, x, y, w, h) {
    ctx.fillStyle = 'rgba(6,20,13,0.82)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
  }

  drawTitle(ctx, match) {
    this.drawOverlayPanel(ctx, 290, 190, 700, 400);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 54px system-ui, sans-serif';
    ctx.fillText('TARKAM CUP', CANVAS_W / 2, 250);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText('Final Antar Kampung', CANVAS_W / 2, 296);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillStyle = TEAMS[0].color;
    ctx.fillText('● Kampung Merdeka', CANVAS_W / 2 - 190, 344);
    ctx.fillStyle = TEAMS[1].color;
    ctx.fillText('● Kampung Seroja', CANVAS_W / 2 + 190, 344);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText('VS', CANVAS_W / 2, 344);
    ctx.fillStyle = '#cfe8d8';
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillText('5-a-side · 2 minutes · one trophy · floodlights on', CANVAS_W / 2, 392);
    ctx.fillText('You play in red — the gold ring is you.', CANVAS_W / 2, 420);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('Press ENTER or click to kick off', CANVAS_W / 2, 480);
    ctx.fillStyle = '#9fd8b4';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText('WASD move · SPACE shoot · CLICK pass · SHIFT sprint', CANVAS_W / 2, 520);
    void match;
  }

  drawGoalBanner(ctx, match) {
    const scorer = TEAMS[match.goalScorer];
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const pulse = 1 + Math.sin(this.time * 8) * 0.03;
    ctx.save();
    ctx.translate(CANVAS_W / 2, 300);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = 'rgba(6,20,13,0.75)';
    ctx.fillRect(-260, -58, 520, 116);
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.strokeRect(-260, -58, 520, 116);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillText('GOOOL!', 0, -6);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText(`${scorer.name}  ${match.score[0]} - ${match.score[1]}`, 0, 38);
    ctx.restore();
  }

  drawPaused(ctx) {
    this.drawOverlayPanel(ctx, 440, 300, 400, 110);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PAUSED', CANVAS_W / 2, 340);
    ctx.fillStyle = '#cfe8d8';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('Press P to resume', CANVAS_W / 2, 378);
  }

  drawFullTime(ctx, match) {
    const [a, b] = match.score;
    const winner = a === b ? null : a > b ? 0 : 1;
    this.drawOverlayPanel(ctx, 330, 170, 620, 440);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillText('FULL TIME', CANVAS_W / 2, 226);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 56px system-ui, sans-serif';
    ctx.fillText(`${a}  -  ${b}`, CANVAS_W / 2, 300);
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText(`${TEAMS[0].name}  vs  ${TEAMS[1].name}`, CANVAS_W / 2, 356);
    ctx.fillStyle = winner === null ? '#cfe8d8' : '#ffd166';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText(
      winner === null
        ? 'It ends level — a replay is earned!'
        : `🏆 ${TEAMS[winner].name} lift the Tarkam Cup!`,
      CANVAS_W / 2,
      404,
    );
    const totalPoss = match.possession[0] + match.possession[1] || 1;
    const poss0 = Math.round((match.possession[0] / totalPoss) * 100);
    ctx.fillStyle = '#cfe8d8';
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillText(
      `Shots  ${match.stats.shots[0]} - ${match.stats.shots[1]}    ·    Passes  ${match.stats.passes[0]} - ${match.stats.passes[1]}    ·    Possession  ${poss0}% - ${100 - poss0}%`,
      CANVAS_W / 2,
      452,
    );
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('Press R or click to play again', CANVAS_W / 2, 520);
    ctx.fillStyle = '#9fd8b4';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText('Terima kasih sudah main — sampai jumpa di final berikutnya!', CANVAS_W / 2, 556);
  }
}

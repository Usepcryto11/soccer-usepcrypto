# Tarkam Cup — Final Antar Kampung

![bounty](https://make.fun/badge/best-soccer-game-20261207-1600.svg)
![rank](https://make.fun/badge/best-soccer-game-20261207-1600/Usepcryto11/soccer-usepcrypto/rank.svg)
![reward](https://make.fun/badge/best-soccer-game-20261207-1600/Usepcryto11/soccer-usepcrypto/reward.svg)

A complete, original 2D soccer game built for the
[best soccer game bounty](https://make.fun/bounty/best-soccer-game-20261207-1600):
the **Tarkam Cup** final under floodlights — Kampung Merdeka FC vs Kampung
Seroja FC, 5-a-side, two minutes on the clock, one trophy.

## Play

Open `game/index.html` in a desktop browser (or `node serve.ts` and visit
http://localhost:8080). No network request, no build step, no library.

- **Move:** WASD or arrow keys — you control the ringed Merdeka player
  nearest the ball (it switches automatically).
- **Shoot:** `Space` — a rising shot at the Seroja goal.
- **Pass:** click anywhere — the ball is played toward that spot.
- **Sprint:** hold `Shift` (drains stamina, shown under your player).
- **Pause:** `P` · **Restart:** `R` · **Sound:** `M`.

## The match

- 5v5 with goalkeepers, defenders, a midfielder and a striker per side.
- AI opponents press, mark, dribble and shoot; AI teammates hold shape and
  support; both goalkeepers track the ball and dive.
- A real clock (02:00 down to 00:00), a live scoreboard, goal celebrations
  with a roaring crowd, and a full-time result screen with match stats.
- Passing, pressing, shooting and stamina reward shaping a move instead of
  chasing the ball.

## Layout

- `game/index.html` — page shell and canvas.
- `game/src/config.js` — pitch, teams, formations and match settings.
- `game/src/input.js` — keyboard and mouse state.
- `game/src/physics.js` — ball movement, kicks, collisions, goals.
- `game/src/ai.js` — opponent and teammate decisions, goalkeeping.
- `game/src/match.js` — match state machine: kick-off, goals, clock, full time.
- `game/src/render.js` — pitch, players, ball, crowd, scoreboard and overlays.
- `game/src/audio.js` — WebAudio bleeps: kicks, whistle, crowd cheer.
- `game/src/main.js` — boot, game loop and screenshot presets.
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes
  `dossier.json` with the kit's vendored `vendor/makefun-game.ts`.

Original art, sounds, names and code — no commercial game is copied.

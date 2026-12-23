# ⚔️ BATTLE ARENA

4 fighters · 1 ring · endless Baba commentary.

The original Muse Battle Arena game, ported faithfully for a public website:
dark-indigo Telugu akhada, glowing BATTLE/ARENA title, bobbing Baba in a pink
turban and orange robe, four round chibi fighters, private room codes, a sandy
circular arena with torches and crowd dots, and confetti winner/rematch voting.

**Play with Baba!** is the hero mode: Baba himself enters the ring as the fourth
fighter, hunts the humans first, and teases you in first-person Telugu while
fighting. Friends can still join a Baba room with the code (3 humans + Baba), or
create a friends room for up to 4 humans. Bots Raju, Seenu, Lakshmi and Gopi
fill empty slots in that order.

Baba speaks 27 pre-recorded Telugu clips (`public/voice/*.mp3`) with English
translations in a cream speech bubble. There is no device text-to-speech
fallback. Voice and sound-effect toggles are separate, default on, and persist.

Built with React + Vite, a canvas arena, Node.js + Express and Socket.IO.
The server is authoritative at ~30 ticks/sec.

## Controls

| Action | Desktop | Phone |
| --- | --- | --- |
| Move | WASD / arrow keys | Left joystick |
| Attack | Space / J (hold to keep swinging) | ATK (hold) |
| Special | K / Shift at full energy | SP (glows yellow when ready) |

Last fighter standing wins. After 40 seconds the ring shrinks — stay in the middle!

## Run locally

Requirements: Node.js 18+.

```bash
npm install
npm run dev      # Vite client :5173 + game server :3001
# or production:
npm run build
npm start        # http://localhost:3001
```

Invite links use `?room=CODE`; opening one pre-fills the room code.

## Test

```bash
npm run build
npm test
```

The integration test boots the real server and verifies health/page serving,
exact fighter and Baba stats, all 27 dialogue clips, room codes and errors,
bot fill order, spawn/energy, movement, exact swing damage, special/winner,
all-human rematch voting, and Play with Baba.

Test-only hooks are inert unless `NODE_ENV=test`; never set that in production.

## Voice clips in Git

MP3s are also stored as `public/voice/*.mp3.b64` text so the project can be
pushed through text-only GitHub tooling. `npm run build` and `npm run dev`
decode them back to MP3 before Vite copies `public/` into `dist/`.

## Deploy on Render

`render.yaml` is included. Push this folder to GitHub, then on Render choose
**New → Blueprint** and select the repository. It creates one free Node web
service (`npm install && npm run build`, `npm start`, health check `/health`)
serving both the client and Socket.IO on Render's injected `PORT`.

Free Render services sleep after inactivity, so the first visit can take a
little while to wake, and in-memory rooms drop on restart.

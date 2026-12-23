# ⚔️ BATTLE ARENA

A complete, functional, real-time **multiplayer browser game**: four fighters enter a
beautiful animated top-down arena, one fighter leaves as champion — with a funny
**Telugu-speaking Baba** who talks directly to you in first person and, in
**Play with Baba!** mode, enters the ring himself (orange robe, white beard, pink
turban) to fight you. His 27 original Telugu lines are recorded voice clips
(`public/voice/*.mp3`) in an energetic style, with a tuned `te-IN` speech-synthesis
fallback if a clip cannot play.

Built with **React + Vite**, **Phaser 3**, **Node.js + Express** and **Socket.IO**.
All characters, graphics (drawn procedurally in Phaser), branding and dialogue are original.
No external assets or APIs.

## Features

- **Exactly 4 fighters per battle** — up to 4 humans in a private room; empty slots are
  filled by clearly labelled server **bots** when the host starts, so it's playable solo.
- **🧔 Play with Baba!** — Baba himself takes one of the 4 slots, hunts the humans first,
  hits hard, uses his *Baba Dhamaka* special and teases you in Telugu while fighting
  ("నా దెబ్బ ఎలా ఉంది?"). Friends can join your Baba room with the code to fight him
  together (3 humans + Baba). Tap Baba on the home screen to hear him.
- **Create Room / Join Room** with short private codes and shareable invite links
  (`https://your-site.example/?room=ABC123`). Opening an invite link pre-fills the code;
  pick a name and fighter, then tap **Join Room**. One-tap **Copy invite link** in the lobby.
- **4 selectable original fighters** with different stats and specials:
  Veerudu 🔥 (balanced), Merupu Meena ⚡ (fast), Konda Kittu 🪨 (tank), Neeli Nila 🌙 (mage).
- **Server-authoritative gameplay**: clients send inputs only; the server simulates movement,
  attacks, specials, cooldowns, knockback, health, eliminations, a shrinking ring, and the
  last-fighter-standing winner at ~30 ticks/sec.
- **Animated Phaser arena**: rotating rune ring, flickering torch pillars, drifting embers,
  slash/special effects, damage numbers, particles, screen shake, health bars, confetti.
- **Telugu Baba voice** — avatar + speech bubble (Telugu script with English subtitles),
  always speaking **directly to you in first person** ("నేనే ఛాంపియన్!"), never third-person
  narrator lines like "Baba is watching". 27 original recorded clips react to lobby, joins,
  battle start, his hits and taunts, low health, eliminations, winner and rematches.
  Separate **Voice ON/OFF** and **SFX ON/OFF** controls; sound effects are procedural
  WebAudio.
- **Winner announcement + rematch**: vote to rematch (all humans) or the host can restart
  instantly; the battle fully resets.
- **Responsive**: desktop keyboard + mobile thumbstick and ATK/SP buttons, no page scrolling
  while fighting.

## Controls

| Action | Desktop | Mobile |
| --- | --- | --- |
| Move | `W A S D` or arrow keys | Left thumbstick |
| Attack | `Space` or `J` | **ATK** button |
| Special (5s cooldown) | `K` or `Shift` | **SP** button |

## Run locally

Requirements: Node.js 18+.

```bash
cd battle-arena
npm install

# Option A — development (Vite client on :5173, game server on :3001, hot reload)
npm run dev
# open http://localhost:5173

# Option B — production build, one server for everything
npm run build
npm start
# open http://localhost:3001
```

To play with friends on your local network in production mode, share
`http://<your-computer's-LAN-IP>:3001/?room=CODE` after creating a room
(the invite link uses whatever origin you opened the game from).

## Test

```bash
npm run build   # page-serving check uses the built client
npm test
```

The integration test boots the real server (test mode), connects two Socket.IO clients and
verifies: health + page serving, room creation, wrong-code rejection, joining via code,
character selection sync, 4-fighter start with labelled bots, countdown → playing, movement,
server-authoritative attack damage, winner detection, rematch reset, and Play-with-Baba
mode (Baba in the ring, a friend joining the Baba room, Baba dealing damage).

> Test-only hooks (`test:teleport`, `test:setHp`, `test:skipCountdown`) exist so the test can
> arrange fighters deterministically. They are **completely inert unless `NODE_ENV=test`** —
> never set that in production.

## Architecture

```
battle-arena/
├── server/index.js        Express + Socket.IO: rooms, authoritative simulation, bots
├── shared/characters.js   Fighter stats/arena constants shared by client and server
├── src/
│   ├── App.jsx            React UI: home, lobby, HUD, winner modal, touch controls
│   ├── game/ArenaScene.js Phaser scene: procedural arena, fighters, effects
│   ├── narrator.js        Baba's first-person Telugu lines, voice clips, WebAudio SFX
│   └── styles.css         Responsive styling
├── public/voice/*.mp3     Baba's 27 original recorded Telugu voice clips
├── tests/integration.mjs  Socket.IO end-to-end test
├── render.yaml            Render Blueprint (one-click public deployment)
└── Dockerfile             Optional container deployment
```

One Node process serves the built React client **and** Socket.IO on the same port
(`process.env.PORT`, default 3001), which makes public deployment simple. Rooms live in
memory; disconnects transfer host, and a mid-match leaver's fighter continues as a bot so
the battle stays fair.

## Deploy as a public website

Any host that runs a long-lived Node process with WebSocket support works.
**Important:** serverless/static-only hosts (plain static file hosting) will *not* work —
Socket.IO needs a persistent server process.

### Option 1 — Render (recommended; `render.yaml` Blueprint included)

**Blueprint (easiest):**

1. Push this folder to a GitHub repository (the `render.yaml` file must be at the repo root).
2. On [render.com](https://render.com): **New → Blueprint**, connect the repository.
3. Render reads `render.yaml` and creates a free Node web service named `battle-arena`
   with build command `npm install && npm run build`, start command `npm start` and
   health check path `/health`. Click **Apply** / **Deploy**.
4. Your game is live at `https://battle-arena.onrender.com` (or similar) — invite links
   like `https://battle-arena.onrender.com/?room=ABC123` just work, WebSockets included.
   Every push to GitHub auto-deploys (`autoDeploy: true`).

**Manual Web Service (same result):**

1. Push this folder to a GitHub repository.
2. On [render.com](https://render.com): **New → Web Service**, connect the repo.
3. Settings:
   - **Runtime:** Node · **Plan:** Free
   - **Build command:** `npm install && npm run build`
   - **Start command:** `npm start`
   - **Health check path:** `/health`
   - Render sets `PORT` automatically; the server reads it. No secrets are needed.
4. Deploy, then optionally add a custom domain in Render's settings; HTTPS is
   provisioned automatically.

> Free Render services sleep after inactivity, so the first visit after a quiet spell
> can take ~30–60 seconds to wake up, and live rooms drop on restart. Fine for casual
> play with friends; upgrade the plan if you want it always-on.

### Option 2 — Railway / Fly.io

- **Railway:** New Project → Deploy from GitHub repo. Set build command
  `npm install && npm run build`, start command `npm start`. Railway injects `PORT`.
- **Fly.io:** `fly launch` (it detects the included `Dockerfile`), then `fly deploy`.
  Make sure the service exposes the port the app listens on (`PORT`, default 3001)
  and allows WebSocket upgrades (Fly does by default).

### Option 3 — Your own VPS / Docker

```bash
docker build -t battle-arena .
docker run -d --restart unless-stopped -p 3001:3001 -e PORT=3001 battle-arena
```

Put a reverse proxy (Caddy or nginx) in front for a domain + HTTPS. With Caddy it's one line:

```
arena.example.com {
    reverse_proxy localhost:3001
}
```

Caddy/nginx handle the WebSocket upgrade for Socket.IO automatically (for nginx, include the
standard `Upgrade`/`Connection` proxy headers). HTTPS matters: clipboard copy and speech
synthesis work best on secure origins.

### Deployment notes

- No environment variables or secrets are required. `PORT` is the only one read.
- Never set `NODE_ENV=test` in production (it enables test hooks).
- Rooms are in-memory, so run **one instance** unless you add the Socket.IO Redis adapter
  and sticky sessions. One small instance comfortably hosts many 4-player rooms.
- Free tiers that sleep when idle will drop live rooms on restart — fine for casual play.

## Baba's greatest hits (original dialogue, first person)

> అరే! నేను రింగులోకి దిగేశాను! నన్ను కొట్టే ధైర్యం ఉందా నీకు?
> *(Hey! I have entered the ring! Do you have the courage to hit me?)*

> హా హా! నా దెబ్బ ఎలా ఉంది? ఇంకా కావాలా?
> *(Ha ha! How was my hit? Want more?)*

> నేనే ఛాంపియన్! హా హా! నాతో ఆడినందుకు ధన్యవాదాలు బాబూ!
> *(I am the champion! Ha ha! Thank you for playing with me!)*

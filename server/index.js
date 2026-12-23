import express from 'express';
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Server } from 'socket.io';
import { ARENA, CHARACTERS, BABA_CHARACTER, BOT_NAMES, characterById } from '../shared/characters.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3001;
const TEST_MODE = process.env.NODE_ENV === 'test';

const app = express();
app.get('/health', (_req, res) => res.json({ ok: true, game: 'BATTLE ARENA', rooms: rooms.size }));

const distDir = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/socket.io')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
} else {
  app.get('/', (_req, res) =>
    res.send('BATTLE ARENA server is running. Build the client with `npm run build`, or use `npm run dev`.'));
}

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

/* ------------------------------------------------------------------ utils */
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const makeCode = () =>
  Array.from({ length: 6 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');

const cleanName = (raw) => {
  const name = String(raw ?? '').replace(/[<>&"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
  return name || 'Fighter';
};
const cleanCharacter = (id) => (CHARACTERS.some((c) => c.id === id) ? id : CHARACTERS[0].id);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/* ------------------------------------------------------------------ rooms */
const rooms = new Map(); // code -> room
let nextId = 1;

function lobbySnapshot(room) {
  return {
    code: room.code,
    mode: room.mode, // 'friends' | 'baba'
    state: room.state,
    hostId: room.hostId,
    players: [...room.players.values()].map((p) => ({
      id: p.id, name: p.name, characterId: p.characterId, ready: p.ready, host: p.id === room.hostId,
    })),
    rematchVotes: room.rematchVotes.size,
    humanCount: room.players.size,
  };
}

function broadcastLobby(room) {
  io.to(room.code).emit('roomUpdate', lobbySnapshot(room));
}

function narrate(room, type, data = {}) {
  io.to(room.code).emit('narrator', { type, ...data });
}

function createRoom(socket, name, characterId, mode = 'friends') {
  let code = makeCode();
  while (rooms.has(code)) code = makeCode();
  const room = {
    code,
    mode: mode === 'baba' ? 'baba' : 'friends',
    hostId: socket.id,
    players: new Map(),
    state: 'lobby', // lobby | countdown | playing | finished
    fighters: [],
    events: [],
    timer: null,
    startedAt: 0,
    countdownEndsAt: 0,
    firstHitDone: false,
    winnerId: null,
    rematchVotes: new Set(),
    arenaRadius: ARENA.radius,
    lastBabaTauntAt: 0,
    lastBabaHitLineAt: 0,
  };
  rooms.set(code, room);
  joinRoom(socket, room, name, characterId);
  return room;
}

function joinRoom(socket, room, name, characterId) {
  socket.join(room.code);
  socket.data.roomCode = room.code;
  room.players.set(socket.id, {
    id: socket.id, name: cleanName(name), characterId: cleanCharacter(characterId), ready: false,
  });
  broadcastLobby(room);
}

function leaveRoom(socket) {
  const code = socket.data.roomCode;
  if (!code) return;
  const room = rooms.get(code);
  socket.leave(code);
  socket.data.roomCode = null;
  if (!room) return;

  room.players.delete(socket.id);
  room.rematchVotes.delete(socket.id);

  if (room.players.size === 0) {
    if (room.timer) clearInterval(room.timer);
    rooms.delete(code);
    return;
  }
  // Host transfer: earliest remaining player becomes host.
  if (room.hostId === socket.id) {
    room.hostId = [...room.players.keys()][0];
    narrate(room, 'hostTransfer');
  }
  // Mid-match leaver: their fighter keeps fighting as a bot so the match stays fair.
  const fighter = room.fighters.find((f) => f.id === socket.id);
  if (fighter && room.state === 'playing') {
    fighter.isBot = true;
    fighter.name = `${fighter.name} (Bot)`;
  }
  broadcastLobby(room);
}

/* ----------------------------------------------------------------- combat */
function spawnPositions() {
  const r = 165;
  return [0, 1, 2, 3].map((i) => {
    const a = (Math.PI / 2) * i - Math.PI / 2;
    return { x: ARENA.cx + Math.cos(a) * r, y: ARENA.cy + Math.sin(a) * r };
  });
}

function startGame(room, { rematch = false } = {}) {
  const humans = [...room.players.values()];
  const usedChars = new Set(humans.map((p) => p.characterId));
  const freeChars = CHARACTERS.filter((c) => !usedChars.has(c.id));
  const positions = spawnPositions();

  const roster = humans.map((p) => ({
    id: p.id, name: p.name, characterId: p.characterId, isBot: false, isBaba: false,
  }));
  // Play with Baba: Baba himself takes one of the 4 slots and fights everyone.
  // Friends may join this room too (max 3 humans) to fight him together.
  if (room.mode === 'baba') {
    roster.push({
      id: `baba-${room.code}`, name: '★ Baba ★',
      characterId: BABA_CHARACTER.id, isBot: true, isBaba: true,
    });
  }
  let botIndex = 0;
  while (roster.length < 4) {
    const character = freeChars[botIndex] || CHARACTERS[Math.floor(Math.random() * CHARACTERS.length)];
    roster.push({
      id: `bot-${room.code}-${botIndex}`,
      name: BOT_NAMES[botIndex % BOT_NAMES.length],
      characterId: character.id,
      isBot: true, isBaba: false,
    });
    botIndex += 1;
  }

  room.fighters = roster.map((entry, i) => {
    const c = characterById(entry.characterId);
    return {
      ...entry,
      x: positions[i].x, y: positions[i].y, vx: 0, vy: 0,
      dirX: ARENA.cx - positions[i].x, dirY: ARENA.cy - positions[i].y,
      hp: c.hp, maxHp: c.hp, speed: c.speed, damage: c.damage,
      alive: true,
      input: { dx: 0, dy: 0 },
      attackReadyAt: 0, specialReadyAt: 0,
      queuedAttack: false, queuedSpecial: false,
      lowHealthAnnounced: false,
      botThinkAt: 0, botTargetId: null, botStrafe: 1,
    };
  });
  for (const f of room.fighters) {
    const m = Math.hypot(f.dirX, f.dirY) || 1;
    f.dirX /= m; f.dirY /= m;
  }

  room.state = 'countdown';
  room.countdownEndsAt = Date.now() + 3000;
  room.startedAt = Date.now();
  room.firstHitDone = false;
  room.lastBabaTauntAt = Date.now();
  room.lastBabaHitLineAt = 0;
  room.winnerId = null;
  room.arenaRadius = ARENA.radius;
  room.rematchVotes.clear();
  room.events = [];

  io.to(room.code).emit('gameStarted', { rematch, mode: room.mode });
  narrate(room, rematch ? 'rematch' : room.mode === 'baba' ? 'babaStart' : 'start');
  broadcastLobby(room);
  broadcastState(room);

  if (room.timer) clearInterval(room.timer);
  let last = Date.now();
  room.timer = setInterval(() => {
    const now = Date.now();
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    tick(room, dt, now);
  }, 33); // ~30 ticks/sec
}

function dealDamage(room, attacker, target, amount, knockback, now) {
  if (!target.alive || room.state !== 'playing') return;
  target.hp = Math.max(0, target.hp - amount);
  const dx = target.x - attacker.x;
  const dy = target.y - attacker.y;
  const m = Math.hypot(dx, dy) || 1;
  target.vx += (dx / m) * knockback;
  target.vy += (dy / m) * knockback;
  room.events.push({
    type: 'hit', x: target.x, y: target.y, amount: Math.round(amount),
    targetId: target.id, attackerId: attacker.id,
  });

  if (attacker.isBaba && target.alive && now - room.lastBabaHitLineAt > 7000) {
    room.lastBabaHitLineAt = now;
    narrate(room, 'babaHit', { name: target.name });
  } else if (!room.firstHitDone && amount > 0) {
    room.firstHitDone = true;
    narrate(room, 'firstHit', { name: target.name });
  }
  if (target.hp > 0 && target.hp / target.maxHp <= 0.3 && !target.lowHealthAnnounced) {
    target.lowHealthAnnounced = true;
    narrate(room, target.isBaba ? 'babaLow' : 'lowHealth', { name: target.name });
  }
  if (target.hp <= 0 && target.alive) {
    target.alive = false;
    target.input = { dx: 0, dy: 0 };
    room.events.push({ type: 'elimination', x: target.x, y: target.y, targetId: target.id });
    narrate(room, target.isBaba ? 'babaDown' : 'elimination', { name: target.name });
    checkWinner(room, now);
  }
}

function checkWinner(room, _now) {
  const alive = room.fighters.filter((f) => f.alive);
  if (alive.length === 1 && room.state === 'playing') {
    room.state = 'finished';
    room.winnerId = alive[0].id;
    room.events.push({ type: 'winner', x: alive[0].x, y: alive[0].y, targetId: alive[0].id });
    narrate(room, alive[0].isBaba ? 'babaWin' : 'winner', { name: alive[0].name });
    broadcastLobby(room);
    broadcastState(room);
    if (room.timer) { clearInterval(room.timer); room.timer = null; }
  } else if (alive.length === 0 && room.state === 'playing') {
    // Simultaneous KO: highest max-HP fighter takes the crown so we always have a winner.
    const winner = [...room.fighters].sort((a, b) => b.maxHp - a.maxHp)[0];
    winner.alive = true; winner.hp = 1;
    room.state = 'finished';
    room.winnerId = winner.id;
    narrate(room, winner.isBaba ? 'babaWin' : 'winner', { name: winner.name });
    broadcastLobby(room);
    broadcastState(room);
    if (room.timer) { clearInterval(room.timer); room.timer = null; }
  }
}

function tryAttack(room, fighter, now) {
  if (!fighter.alive || now < fighter.attackReadyAt || room.state !== 'playing') return;
  fighter.attackReadyAt = now + 450;
  room.events.push({
    type: 'slash', x: fighter.x + fighter.dirX * 46, y: fighter.y + fighter.dirY * 46,
    dirX: fighter.dirX, dirY: fighter.dirY, attackerId: fighter.id,
    characterId: fighter.characterId,
  });
  for (const target of room.fighters) {
    if (target.id === fighter.id || !target.alive) continue;
    const d = dist(fighter, target);
    if (d > 84) continue;
    const dot = ((target.x - fighter.x) * fighter.dirX + (target.y - fighter.y) * fighter.dirY) / (d || 1);
    if (dot > 0.15 || d < 40) dealDamage(room, fighter, target, fighter.damage, 260, now);
  }
}

function trySpecial(room, fighter, now) {
  if (!fighter.alive || now < fighter.specialReadyAt || room.state !== 'playing') return;
  fighter.specialReadyAt = now + 5000;
  // Veerudu dashes; everyone else bursts in place. Same server rules either way.
  if (fighter.characterId === 'veerudu') {
    fighter.vx += fighter.dirX * 620;
    fighter.vy += fighter.dirY * 620;
  }
  const radius = fighter.isBaba ? 142 : fighter.characterId === 'kittu' ? 135 : 118;
  const knock = fighter.isBaba ? 640 : fighter.characterId === 'kittu' ? 620 : 430;
  room.events.push({
    type: 'special', x: fighter.x, y: fighter.y, radius,
    attackerId: fighter.id, characterId: fighter.characterId,
  });
  for (const target of room.fighters) {
    if (target.id === fighter.id || !target.alive) continue;
    if (dist(fighter, target) <= radius) {
      dealDamage(room, fighter, target, fighter.damage * 1.7, knock, now);
    }
  }
}

function botBrain(room, bot, now) {
  if (!bot.alive) return;
  if (now >= bot.botThinkAt) {
    bot.botThinkAt = now + (bot.isBaba ? 140 + Math.random() * 120 : 220 + Math.random() * 180);
    const foes = room.fighters.filter((f) => f.alive && f.id !== bot.id);
    // Baba hunts the humans first — that is the whole point of his mode.
    foes.sort((a, b) => {
      if (bot.isBaba && a.isBot !== b.isBot) return a.isBot ? 1 : -1;
      return dist(bot, a) - dist(bot, b);
    });
    bot.botTargetId = foes[0]?.id ?? null;
    if (Math.random() < 0.25) bot.botStrafe *= -1;
  }
  const target = room.fighters.find((f) => f.id === bot.botTargetId && f.alive);
  if (!target) { bot.input = { dx: 0, dy: 0 }; return; }
  const dx = target.x - bot.x;
  const dy = target.y - bot.y;
  const d = Math.hypot(dx, dy) || 1;
  // Approach, then circle-strafe in striking range so fights look alive.
  const approach = d > 62 ? 1 : 0.15;
  bot.input = {
    dx: (dx / d) * approach + (-dy / d) * 0.55 * bot.botStrafe,
    dy: (dy / d) * approach + (dx / d) * 0.55 * bot.botStrafe,
  };
  if (d < 84 && Math.random() < (bot.isBaba ? 0.92 : 0.75)) bot.queuedAttack = true;
  if (d < (bot.isBaba ? 128 : 105) && Math.random() < (bot.isBaba ? 0.4 : 0.22)) bot.queuedSpecial = true;
  // Stay inside the shrinking ring.
  const fromCentre = Math.hypot(bot.x - ARENA.cx, bot.y - ARENA.cy);
  if (fromCentre > room.arenaRadius - 46) {
    bot.input = { dx: (ARENA.cx - bot.x) / (fromCentre || 1), dy: (ARENA.cy - bot.y) / (fromCentre || 1) };
  }
}

function tick(room, dt, now) {
  if (room.state === 'countdown' && now >= room.countdownEndsAt) {
    room.state = 'playing';
    room.startedAt = now;
    narrate(room, 'fight');
  }

  // Ring shrinks after 50s so every battle ends.
  if (room.state === 'playing') {
    const elapsed = (now - room.startedAt) / 1000;
    room.arenaRadius = elapsed < 50
      ? ARENA.radius
      : Math.max(128, ARENA.radius - (elapsed - 50) * 3.4);
  }

  for (const f of room.fighters) {
    if (!f.alive) continue;
    if (room.state === 'playing' && f.isBot) botBrain(room, f, now);

    if (room.state === 'playing') {
      if (f.queuedAttack) { f.queuedAttack = false; tryAttack(room, f, now); }
      if (f.queuedSpecial) { f.queuedSpecial = false; trySpecial(room, f, now); }
    }

    let { dx, dy } = f.input;
    const mag = Math.hypot(dx, dy);
    if (mag > 1) { dx /= mag; dy /= mag; }
    if (room.state === 'playing' && mag > 0.08) {
      f.dirX = dx / (Math.hypot(dx, dy) || 1);
      f.dirY = dy / (Math.hypot(dx, dy) || 1);
      f.x += dx * f.speed * dt;
      f.y += dy * f.speed * dt;
    }
    // Knockback physics with friction.
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    f.vx *= Math.pow(0.0015, dt);
    f.vy *= Math.pow(0.0015, dt);
    if (Math.abs(f.vx) < 2) f.vx = 0;
    if (Math.abs(f.vy) < 2) f.vy = 0;

    // Separation so fighters don't stack.
    for (const other of room.fighters) {
      if (other.id === f.id || !other.alive) continue;
      const d = dist(f, other);
      if (d > 0 && d < 44) {
        f.x += ((f.x - other.x) / d) * (44 - d) * 0.5;
        f.y += ((f.y - other.y) / d) * (44 - d) * 0.5;
      }
    }

    // Hard arena wall (slightly beyond the safe ring).
    const fromCentre = Math.hypot(f.x - ARENA.cx, f.y - ARENA.cy);
    const wall = ARENA.radius + 18;
    if (fromCentre > wall) {
      f.x = ARENA.cx + ((f.x - ARENA.cx) / fromCentre) * wall;
      f.y = ARENA.cy + ((f.y - ARENA.cy) / fromCentre) * wall;
    }

    // Ring hazard.
    if (room.state === 'playing' && fromCentre > room.arenaRadius) {
      f.hp = Math.max(0, f.hp - 7 * dt);
      if (f.hp <= 0 && f.alive) {
        f.alive = false;
        room.events.push({ type: 'elimination', x: f.x, y: f.y, targetId: f.id });
        narrate(room, f.isBaba ? 'babaDown' : 'elimination', { name: f.name });
        checkWinner(room, now);
      }
    }
  }

  // Baba teases you while he fights (first person, direct — never narrator talk).
  if (room.mode === 'baba' && room.state === 'playing' && now - room.lastBabaTauntAt > 13000) {
    const baba = room.fighters.find((f) => f.isBaba);
    if (baba?.alive) {
      room.lastBabaTauntAt = now;
      narrate(room, 'babaTaunt');
    }
  }

  broadcastState(room);
}

function broadcastState(room) {
  const now = Date.now();
  io.to(room.code).emit('gameState', {
    code: room.code,
    mode: room.mode,
    state: room.state,
    countdown: room.state === 'countdown'
      ? Math.max(0, Math.ceil((room.countdownEndsAt - now) / 1000)) : 0,
    arenaRadius: Math.round(room.arenaRadius),
    winnerId: room.winnerId,
    fighters: room.fighters.map((f) => ({
      id: f.id, name: f.name, characterId: f.characterId, isBot: f.isBot, isBaba: Boolean(f.isBaba),
      x: Math.round(f.x), y: Math.round(f.y),
      dirX: Number(f.dirX.toFixed(2)), dirY: Number(f.dirY.toFixed(2)),
      hp: Math.ceil(f.hp), maxHp: f.maxHp, alive: f.alive,
      moving: Math.hypot(f.input.dx, f.input.dy) > 0.08,
      attackCd: clamp((f.attackReadyAt - now) / 450, 0, 1),
      specialCd: clamp((f.specialReadyAt - now) / 5000, 0, 1),
    })),
    events: room.events.splice(0, room.events.length),
  });
}

/* ---------------------------------------------------------------- sockets */
io.on('connection', (socket) => {
  const myRoom = () => rooms.get(socket.data.roomCode);
  const myFighter = () => myRoom()?.fighters.find((f) => f.id === socket.id);

  socket.on('createRoom', (payload = {}, ack) => {
    if (typeof ack !== 'function') return;
    leaveRoom(socket);
    const room = createRoom(socket, payload.name, payload.characterId, payload.mode);
    ack({ ok: true, code: room.code, playerId: socket.id, mode: room.mode });
    narrate(room, room.mode === 'baba' ? 'babaLobby' : 'lobby');
  });

  socket.on('joinRoom', (payload = {}, ack) => {
    if (typeof ack !== 'function') return;
    const code = String(payload.code ?? '').toUpperCase().trim();
    if (!/^[A-Z0-9]{4,8}$/.test(code)) return ack({ ok: false, error: 'That room code looks wrong.' });
    const room = rooms.get(code);
    if (!room) return ack({ ok: false, error: 'Room not found. Check the code or invite link.' });
    if (room.state !== 'lobby') return ack({ ok: false, error: 'That battle already started. Ask for a rematch invite!' });
    const humanCap = room.mode === 'baba' ? 3 : 4; // Baba takes the 4th slot
    if (room.players.size >= humanCap) {
      return ack({ ok: false, error: room.mode === 'baba'
        ? 'That Baba room is full (3 humans + Baba).'
        : 'That room is full (4 fighters).' });
    }
    leaveRoom(socket);
    joinRoom(socket, room, payload.name, payload.characterId);
    ack({ ok: true, code: room.code, playerId: socket.id, mode: room.mode });
    narrate(room, 'join', { name: cleanName(payload.name) });
  });

  socket.on('selectCharacter', (payload = {}) => {
    const room = myRoom();
    const player = room?.players.get(socket.id);
    if (!room || !player || room.state !== 'lobby') return;
    player.characterId = cleanCharacter(payload.characterId);
    broadcastLobby(room);
  });

  socket.on('setReady', (payload = {}) => {
    const room = myRoom();
    const player = room?.players.get(socket.id);
    if (!room || !player) return;
    player.ready = Boolean(payload.ready);
    broadcastLobby(room);
  });

  socket.on('startGame', () => {
    const room = myRoom();
    if (!room || room.hostId !== socket.id) return;
    if (room.state !== 'lobby' && room.state !== 'finished') return;
    startGame(room);
  });

  socket.on('rematchVote', (payload = {}) => {
    const room = myRoom();
    if (!room || room.state !== 'finished') return;
    room.rematchVotes.add(socket.id);
    broadcastLobby(room);
    const hostForced = payload.force === true && room.hostId === socket.id;
    if (hostForced || room.rematchVotes.size >= room.players.size) {
      startGame(room, { rematch: true });
    } else {
      narrate(room, 'rematchVote');
    }
  });

  socket.on('input', (payload = {}) => {
    const fighter = myFighter();
    if (!fighter || fighter.isBot) return;
    const dx = Number(payload.dx);
    const dy = Number(payload.dy);
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) return;
    fighter.input = { dx: clamp(dx, -1, 1), dy: clamp(dy, -1, 1) };
  });

  socket.on('attack', () => { const f = myFighter(); if (f && !f.isBot) f.queuedAttack = true; });
  socket.on('special', () => { const f = myFighter(); if (f && !f.isBot) f.queuedSpecial = true; });

  socket.on('leaveRoom', () => leaveRoom(socket));
  socket.on('disconnect', () => leaveRoom(socket));

  // Test-only hooks: compiled in but completely inert unless NODE_ENV=test.
  // They let the integration test arrange fighters deterministically instead
  // of relying on bot randomness. Never enable NODE_ENV=test in production.
  if (TEST_MODE) {
    socket.on('test:teleport', (payload = {}) => {
      const room = myRoom();
      const f = room?.fighters.find((x) => x.id === payload.fighterId);
      if (!f) return;
      f.x = clamp(Number(payload.x) || ARENA.cx, 40, ARENA.width - 40);
      f.y = clamp(Number(payload.y) || ARENA.cy, 40, ARENA.height - 40);
      f.vx = 0; f.vy = 0;
    });
    socket.on('test:setHp', (payload = {}) => {
      const room = myRoom();
      const f = room?.fighters.find((x) => x.id === payload.fighterId);
      if (f) f.hp = clamp(Number(payload.hp) || 1, 1, f.maxHp);
    });
    socket.on('test:skipCountdown', () => {
      const room = myRoom();
      if (room && room.state === 'countdown') room.countdownEndsAt = Date.now();
    });
  }
});

// Sweep any orphaned empty rooms (disconnects normally clean these up).
setInterval(() => {
  for (const [code, room] of rooms) {
    if (room.players.size === 0) {
      if (room.timer) clearInterval(room.timer);
      rooms.delete(code);
    }
  }
}, 60_000).unref();

server.listen(PORT, () => {
  console.log(`⚔️  BATTLE ARENA server listening on http://localhost:${PORT}`);
});

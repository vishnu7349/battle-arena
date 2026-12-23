// Automated end-to-end test: boots the real server in test mode and plays
// a scripted match with two real Socket.IO clients.
// Run `npm run build` first for the page-serving check, then `npm test`.
import { spawn } from 'node:child_process';
import { io } from 'socket.io-client';

const PORT = 3457;
const BASE = `http://localhost:${PORT}`;
let failures = 0;

function check(label, condition) {
  if (condition) {
    console.log(`  ✅ ${label}`);
  } else {
    failures += 1;
    console.error(`  ❌ ${label}`);
  }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitFor(label, fn, timeoutMs = 8000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const value = await fn();
    if (value) return value;
    await sleep(60);
  }
  throw new Error(`Timed out waiting for: ${label}`);
}

function emitAck(socket, event, payload) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`No ack for ${event}`)), 5000);
    socket.emit(event, payload, (res) => { clearTimeout(timer); resolve(res); });
  });
}

const server = spawn('node', ['server/index.js'], {
  env: { ...process.env, PORT: String(PORT), NODE_ENV: 'test' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
server.stderr.on('data', (d) => process.stderr.write(`[server] ${d}`));

try {
  console.log('⚔️  BATTLE ARENA integration test');

  await waitFor('server health', async () => {
    try { return (await fetch(`${BASE}/health`)).ok; } catch { return false; }
  }).catch(async () => {
    // waitFor polls a sync fn; do a simple retry loop instead.
    for (let i = 0; i < 60; i += 1) {
      try { if ((await fetch(`${BASE}/health`)).ok) return; } catch { /* retry */ }
      await sleep(200);
    }
    throw new Error('Server never became healthy');
  });
  const health = await (await fetch(`${BASE}/health`)).json();
  check('GET /health returns ok', health.ok === true);

  const page = await fetch(`${BASE}/`);
  const html = await page.text();
  check('GET / serves the game page', page.ok && html.includes('BATTLE ARENA'));

  const a = io(BASE, { transports: ['websocket'] });
  const b = io(BASE, { transports: ['websocket'] });
  const stateA = { room: null, game: null, started: 0 };
  a.on('roomUpdate', (r) => { stateA.room = r; });
  a.on('gameState', (g) => { stateA.game = g; });
  a.on('gameStarted', () => { stateA.started += 1; });
  await Promise.all([
    new Promise((r) => a.on('connect', r)),
    new Promise((r) => b.on('connect', r)),
  ]);
  check('two clients connect via Socket.IO', a.connected && b.connected);

  const created = await emitAck(a, 'createRoom', { name: 'Alice', characterId: 'veerudu' });
  check('create room returns a private code', created.ok && /^[A-Z0-9]{6}$/.test(created.code));

  const badJoin = await emitAck(b, 'joinRoom', { code: 'ZZZZZZ', name: 'Bob', characterId: 'meena' });
  check('joining a wrong code is rejected', badJoin.ok === false);

  const joined = await emitAck(b, 'joinRoom', { code: created.code, name: 'Bob', characterId: 'kittu' });
  check('second client joins via room code (invite flow)', joined.ok === true);
  await waitFor('room with 2 humans', () => stateA.room?.players.length === 2);
  check('lobby shows both humans', stateA.room.players.length === 2);

  b.emit('selectCharacter', { characterId: 'meena' });
  await waitFor('character change', () =>
    stateA.room?.players.find((p) => p.name === 'Bob')?.characterId === 'meena');
  check('character selection syncs to the room', true);

  a.emit('startGame');
  await waitFor('game state', () => stateA.game?.fighters?.length === 4);
  check('battle starts with exactly 4 fighters', stateA.game.fighters.length === 4);
  check('empty slots are filled by labelled bots',
    stateA.game.fighters.filter((f) => f.isBot).length === 2
    && stateA.game.fighters.filter((f) => f.isBot).every((f) => f.name.startsWith('Bot')));
  check('all fighters start at full health',
    stateA.game.fighters.every((f) => f.hp === f.maxHp && f.alive));

  a.emit('test:skipCountdown');
  await waitFor('playing state', () => stateA.game?.state === 'playing');
  check('countdown transitions to playing', true);

  const alice = () => stateA.game.fighters.find((f) => f.name === 'Alice');
  const bob = () => stateA.game.fighters.find((f) => f.name === 'Bob');
  const bots = () => stateA.game.fighters.filter((f) => f.isBot);

  // Movement: park everyone else far away, then drive Alice right.
  a.emit('test:teleport', { fighterId: alice().id, x: 380, y: 300 });
  a.emit('test:teleport', { fighterId: bob().id, x: 740, y: 300 });
  bots().forEach((bot, i) => a.emit('test:teleport', { fighterId: bot.id, x: 230, y: 180 + i * 240 }));
  await sleep(250);
  const startX = alice().x;
  a.emit('input', { dx: 1, dy: 0 });
  await sleep(650);
  a.emit('input', { dx: 0, dy: 0 });
  check(`movement input moves the fighter (x ${startX} -> ${alice().x})`, alice().x > startX + 40);

  // Attack: place Bob directly in front of Alice (she faces right) and hit him.
  a.emit('test:teleport', { fighterId: alice().id, x: 480, y: 300 });
  a.emit('test:teleport', { fighterId: bob().id, x: 532, y: 300 });
  bots().forEach((bot, i) => a.emit('test:teleport', { fighterId: bot.id, x: 230, y: 180 + i * 240 }));
  a.emit('input', { dx: 1, dy: 0 });
  await sleep(120);
  a.emit('input', { dx: 0, dy: 0 });
  const bobHpBefore = bob().hp;
  a.emit('attack');
  await waitFor('Bob takes damage', () => bob().hp < bobHpBefore, 3000);
  check(`attack deals server-authoritative damage (Bob HP ${bobHpBefore} -> ${bob().hp})`,
    bob().hp < bobHpBefore);

  // Winner: weaken everyone else, cluster them, and finish with a special.
  for (const f of stateA.game.fighters) {
    if (f.name !== 'Alice') a.emit('test:setHp', { fighterId: f.id, hp: 1 });
  }
  a.emit('test:teleport', { fighterId: alice().id, x: 480, y: 300 });
  const others = stateA.game.fighters.filter((f) => f.name !== 'Alice');
  const spots = [[524, 300], [436, 300], [480, 344]];
  others.forEach((f, i) => a.emit('test:teleport', { fighterId: f.id, x: spots[i][0], y: spots[i][1] }));
  await sleep(200);
  a.emit('special');
  await waitFor('finished state', () => stateA.game?.state === 'finished', 5000);
  check('last fighter standing is announced as winner',
    stateA.game.winnerId === alice().id && alice().alive);

  // Rematch: both humans vote, a fresh battle must start at full health.
  const startedBefore = stateA.started;
  a.emit('rematchVote', {});
  b.emit('rematchVote', {});
  await waitFor('rematch started', () => stateA.started > startedBefore, 5000);
  a.emit('test:skipCountdown');
  await waitFor('rematch playing', () =>
    stateA.game?.state === 'playing' && stateA.game.fighters.every((f) => f.alive && f.hp === f.maxHp));
  check('rematch resets all 4 fighters to full health and plays again',
    stateA.game.fighters.length === 4);

  // Play with Baba: Baba takes a slot, a friend joins the Baba room, Baba fights.
  const c = io(BASE, { transports: ['websocket'] });
  const d = io(BASE, { transports: ['websocket'] });
  const stateC = { room: null, game: null, narrator: [] };
  c.on('roomUpdate', (r) => { stateC.room = r; });
  c.on('gameState', (g) => { stateC.game = g; });
  c.on('narrator', (n) => stateC.narrator.push(n.type));
  await Promise.all([
    new Promise((r) => c.on('connect', r)),
    new Promise((r) => d.on('connect', r)),
  ]);
  const babaRoom = await emitAck(c, 'createRoom', { name: 'Chotu', characterId: 'veerudu', mode: 'baba' });
  check('Play with Baba room created in baba mode', babaRoom.ok && babaRoom.mode === 'baba');
  const friendJoined = await emitAck(d, 'joinRoom', { code: babaRoom.code, name: 'Friend', characterId: 'meena' });
  check('friend joins the Baba room by code', friendJoined.ok && friendJoined.mode === 'baba');
  await waitFor('baba lobby with 2 humans', () => stateC.room?.players.length === 2 && stateC.room?.mode === 'baba');
  c.emit('startGame');
  await waitFor('baba battle state', () => stateC.game?.fighters?.length === 4);
  const babaFighter = () => stateC.game.fighters.find((f) => f.isBaba);
  check('Baba himself is in the ring (4 fighters total)',
    Boolean(babaFighter()) && babaFighter().characterId === 'baba'
    && stateC.game.fighters.filter((f) => !f.isBot).length === 2);
  check('Baba start line announced', stateC.narrator.includes('babaStart'));
  c.emit('test:skipCountdown');
  await waitFor('baba battle playing', () => stateC.game?.state === 'playing');
  const chotu = () => stateC.game.fighters.find((f) => f.name === 'Chotu');
  // Park everyone else away, put Chotu in Baba's reach: Baba hunts humans first.
  for (const f of stateC.game.fighters) {
    if (f.name === 'Friend' || (f.isBot && !f.isBaba)) {
      c.emit('test:teleport', { fighterId: f.id, x: 240, y: 170 });
    }
  }
  c.emit('test:teleport', { fighterId: babaFighter().id, x: 480, y: 300 });
  c.emit('test:teleport', { fighterId: chotu().id, x: 528, y: 300 });
  const chotuHpBefore = chotu().hp;
  await waitFor('Baba damages the player', () => chotu().hp < chotuHpBefore, 6000);
  check(`Baba fights and deals damage (Chotu HP ${chotuHpBefore} -> ${chotu().hp})`,
    chotu().hp < chotuHpBefore);
  c.disconnect();
  d.disconnect();

  a.disconnect();
  b.disconnect();
} catch (err) {
  failures += 1;
  console.error(`  ❌ ${err.message}`);
} finally {
  server.kill('SIGTERM');
  await sleep(300);
}

if (failures > 0) {
  console.error(`\n💥 ${failures} check(s) failed`);
  process.exit(1);
}
console.log('\n🏆 All integration checks passed');
process.exit(0);

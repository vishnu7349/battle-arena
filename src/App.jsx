import React, { useCallback, useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import { io } from 'socket.io-client';
import { ARENA, CHARACTERS, BABA_CHARACTER, characterById } from '../shared/characters.js';
import ArenaScene from './game/ArenaScene.js';
import { pickLine, playSfx, speakLine } from './narrator.js';

const inviteCodeFromUrl = () => {
  try {
    return (new URLSearchParams(window.location.search).get('room') || '')
      .toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  } catch { return ''; }
};

function BabaAvatar() {
  // Original procedural Baba: turban, beard, sunglasses and a big grin.
  return (
    <svg viewBox="0 0 100 100" className="baba-avatar" aria-label="Baba" role="img">
      <circle cx="50" cy="52" r="46" fill="#3b0764" />
      <circle cx="50" cy="52" r="43" fill="#f59e0b" opacity="0.25" />
      <ellipse cx="50" cy="66" rx="26" ry="24" fill="#f8fafc" />
      <circle cx="50" cy="48" r="24" fill="#f2c49b" />
      <path d="M24 44 Q26 16 50 14 Q76 16 76 44 Q63 34 50 34 Q37 34 24 44Z" fill="#ec4899" />
      <path d="M24 44 Q50 30 76 44 L76 50 Q50 38 24 50Z" fill="#f59e0b" />
      <circle cx="50" cy="20" r="7" fill="#ef4444" />
      <circle cx="50" cy="20" r="3" fill="#ffd166" />
      <rect x="28" y="44" width="18" height="11" rx="5" fill="#111827" />
      <rect x="54" y="44" width="18" height="11" rx="5" fill="#111827" />
      <rect x="44" y="47" width="12" height="4" fill="#111827" />
      <path d="M38 68 Q50 78 62 68" stroke="#92400e" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M30 58 Q34 84 50 88 Q66 84 70 58 Q60 70 50 70 Q40 70 30 58Z" fill="#f8fafc" opacity="0.92" />
    </svg>
  );
}

function SoundToggles({ voiceOn, sfxOn, setVoiceOn, setSfxOn }) {
  return (
    <div className="toggles">
      <button type="button" className={voiceOn ? 'toggle on' : 'toggle'} onClick={() => setVoiceOn((v) => !v)} title="Baba voice on/off">
        🗣️ Voice {voiceOn ? 'ON' : 'OFF'}
      </button>
      <button type="button" className={sfxOn ? 'toggle on' : 'toggle'} onClick={() => setSfxOn((v) => !v)} title="Sound effects on/off">
        🔊 SFX {sfxOn ? 'ON' : 'OFF'}
      </button>
    </div>
  );
}

function StatBar({ label, value, max, colour }) {
  return (
    <div className="stat">
      <span>{label}</span>
      <div className="stat-track"><div style={{ width: `${Math.min(100, (value / max) * 100)}%`, background: colour }} /></div>
      <b>{value}</b>
    </div>
  );
}

function CharacterSelect({ characterId, onSelect }) {
  return (
    <div className="characters">
      {CHARACTERS.map((c) => (
        <button
          key={c.id}
          type="button"
          className={characterId === c.id ? 'character selected' : 'character'}
          style={{ '--fighter': c.css }}
          onClick={() => onSelect(c.id)}
        >
          <div className="character-emoji">{c.emoji}</div>
          <h3>{c.name}</h3>
          <div className="character-telugu">{c.telugu}</div>
          <p className="character-title">{c.title}</p>
          <p className="character-blurb">{c.blurb}</p>
          <StatBar label="HP" value={c.hp} max={175} colour="#4ade80" />
          <StatBar label="SPD" value={c.speed} max={292} colour="#38bdf8" />
          <StatBar label="DMG" value={c.damage} max={17} colour="#fb7185" />
          <p className="special">✨ {c.specialName}<span>{c.specialDesc}</span></p>
        </button>
      ))}
    </div>
  );
}

export default function App() {
  const [screen, setScreen] = useState('home'); // home | lobby | game
  const [name, setName] = useState(() => localStorage.getItem('battle-arena-name') || '');
  const [characterId, setCharacterId] = useState('veerudu');
  const [joinCode, setJoinCode] = useState(inviteCodeFromUrl);
  const [invited] = useState(() => Boolean(inviteCodeFromUrl()));
  const [room, setRoom] = useState(null);
  const [gameState, setGameState] = useState(null);
  const [myId, setMyId] = useState(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const [sfxOn, setSfxOn] = useState(true);
  const [baba, setBaba] = useState(() => pickLine('welcome'));
  const [babaTick, setBabaTick] = useState(0);
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  const socketRef = useRef(null);
  const bridgeRef = useRef({ state: null, events: [], myId: null });
  const phaserRef = useRef(null);
  const phaserParentRef = useRef(null);
  const keysRef = useRef(new Set());
  const joystickRef = useRef({ dx: 0, dy: 0 });
  const voiceRef = useRef(voiceOn);
  const sfxRef = useRef(sfxOn);
  const lastCountdownRef = useRef(null);
  voiceRef.current = voiceOn;
  sfxRef.current = sfxOn;

  const sayBaba = useCallback((type) => {
    const line = pickLine(type);
    setBaba(line);
    setBabaTick((t) => t + 1);
    speakLine(line, voiceRef.current);
  }, []);

  /* ------------------------------------------------------------ socket */
  useEffect(() => {
    const socket = io();
    socketRef.current = socket;

    socket.on('roomUpdate', (snapshot) => setRoom(snapshot));
    socket.on('gameStarted', () => {
      bridgeRef.current.state = null;
      bridgeRef.current.events = [];
      setGameState(null);
      setScreen('game');
    });
    socket.on('gameState', (state) => {
      bridgeRef.current.state = state;
      if (state.events?.length) {
        bridgeRef.current.events.push(...state.events);
        for (const ev of state.events) {
          if (ev.type === 'hit') playSfx('hit', sfxRef.current);
          if (ev.type === 'slash') playSfx('slash', sfxRef.current);
          if (ev.type === 'special') playSfx('special', sfxRef.current);
          if (ev.type === 'elimination') playSfx('elimination', sfxRef.current);
          if (ev.type === 'winner') playSfx('win', sfxRef.current);
        }
      }
      if (state.state === 'countdown' && state.countdown !== lastCountdownRef.current) {
        lastCountdownRef.current = state.countdown;
        playSfx('countdown', sfxRef.current);
      }
      setGameState(state);
    });
    socket.on('narrator', ({ type }) => {
      sayBaba(type);
      if (type === 'fight') playSfx('fight', sfxRef.current);
    });
    socket.on('disconnect', () => setError('Connection lost. Refresh to reconnect.'));

    return () => { socket.disconnect(); socketRef.current = null; };
  }, [sayBaba]);

  /* ------------------------------------------------------------ phaser */
  useEffect(() => {
    if (screen !== 'game' || !phaserParentRef.current || phaserRef.current) return undefined;
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: phaserParentRef.current,
      width: ARENA.width,
      height: ARENA.height,
      backgroundColor: '#160b2e',
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      scene: [new ArenaScene(bridgeRef.current)],
      render: { antialias: true },
      fps: { target: 60 },
    });
    phaserRef.current = game;
    return () => {
      game.destroy(true);
      phaserRef.current = null;
    };
  }, [screen]);

  /* ------------------------------------------------------------- input */
  const sendInput = useCallback(() => {
    const keys = keysRef.current;
    let dx = joystickRef.current.dx;
    let dy = joystickRef.current.dy;
    if (keys.has('left')) dx -= 1;
    if (keys.has('right')) dx += 1;
    if (keys.has('up')) dy -= 1;
    if (keys.has('down')) dy += 1;
    const mag = Math.hypot(dx, dy);
    if (mag > 1) { dx /= mag; dy /= mag; }
    socketRef.current?.emit('input', { dx, dy });
  }, []);

  useEffect(() => {
    if (screen !== 'game') return undefined;
    const keyMap = {
      KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down',
      KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
    };
    const onKeyDown = (e) => {
      if (keyMap[e.code] || e.code === 'Space') e.preventDefault();
      if (e.repeat) return;
      if (keyMap[e.code]) { keysRef.current.add(keyMap[e.code]); sendInput(); }
      if (e.code === 'Space' || e.code === 'KeyJ') socketRef.current?.emit('attack');
      if (e.code === 'KeyK' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        socketRef.current?.emit('special');
      }
    };
    const onKeyUp = (e) => {
      if (keyMap[e.code]) { keysRef.current.delete(keyMap[e.code]); sendInput(); }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    const heartbeat = setInterval(sendInput, 140);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      clearInterval(heartbeat);
      keysRef.current.clear();
      joystickRef.current = { dx: 0, dy: 0 };
      socketRef.current?.emit('input', { dx: 0, dy: 0 });
    };
  }, [screen, sendInput]);

  /* ----------------------------------------------------------- actions */
  const rememberName = () => {
    const clean = name.trim().slice(0, 16) || 'Fighter';
    localStorage.setItem('battle-arena-name', clean);
    return clean;
  };

  const enterRoom = (res) => {
    setBusy(false);
    if (!res?.ok) { setError(res?.error || 'Something went wrong. Try again.'); return; }
    setError('');
    setMyId(res.playerId);
    bridgeRef.current.myId = res.playerId;
    setScreen('lobby');
    window.history.replaceState(null, '', `?room=${res.code}`);
  };

  const createRoom = (mode = 'friends') => {
    playSfx('click', sfxOn);
    setBusy(true); setError('');
    socketRef.current?.emit('createRoom', { name: rememberName(), characterId, mode }, enterRoom);
  };
  const playWithBaba = () => createRoom('baba');

  const joinRoom = () => {
    playSfx('click', sfxOn);
    const code = joinCode.toUpperCase().trim();
    if (!code) { setError('Enter a room code, or use an invite link.'); return; }
    setBusy(true); setError('');
    socketRef.current?.emit('joinRoom', { code, name: rememberName(), characterId }, enterRoom);
  };

  const leaveRoom = () => {
    socketRef.current?.emit('leaveRoom');
    setRoom(null); setGameState(null); setScreen('home');
    bridgeRef.current.state = null; bridgeRef.current.events = [];
    window.history.replaceState(null, '', window.location.pathname);
    sayBaba('welcome');
  };

  const selectCharacter = (id) => {
    setCharacterId(id);
    playSfx('click', sfxOn);
    if (screen === 'lobby') socketRef.current?.emit('selectCharacter', { characterId: id });
  };

  const inviteLink = room ? `${window.location.origin}${window.location.pathname}?room=${room.code}` : '';
  const copyInvite = async () => {
    try {
      await navigator.clipboard.writeText(inviteLink);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = inviteLink;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  /* ---------------------------------------------------------- joystick */
  const joystickPointer = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = (e.clientX - cx) / (rect.width / 2);
    let dy = (e.clientY - cy) / (rect.height / 2);
    const mag = Math.hypot(dx, dy);
    if (mag > 1) { dx /= mag; dy /= mag; }
    if (mag < 0.14) { dx = 0; dy = 0; }
    joystickRef.current = { dx, dy };
    setKnob({ x: dx * 34, y: dy * 34 });
    sendInput();
  };
  const joystickEnd = () => {
    joystickRef.current = { dx: 0, dy: 0 };
    setKnob({ x: 0, y: 0 });
    sendInput();
  };

  const me = room?.players.find((p) => p.id === myId);
  const isHost = room?.hostId === myId;
  const winner = gameState?.fighters.find((f) => f.id === gameState.winnerId);
  const myFighter = gameState?.fighters.find((f) => f.id === myId);

  return (
    <div className={`app screen-${screen}`}>
      <header className="topbar">
        <div className="logo">⚔️ BATTLE <span>ARENA</span></div>
        <SoundToggles voiceOn={voiceOn} sfxOn={sfxOn} setVoiceOn={setVoiceOn} setSfxOn={setSfxOn} />
      </header>

      {error && <div className="error" role="alert">{error}</div>}

      {screen === 'home' && (
        <main className="home">
          <section className="hero">
            <h1>BATTLE<br /><span>ARENA</span></h1>
            <p className="tagline">4 fighters. 1 winner. 1 very funny Telugu Baba. 🎤</p>
            <div className="baba-row">
              <button
                type="button"
                className="baba-tap"
                onClick={() => sayBaba('tapBaba')}
                title="Tap Baba to hear him"
                aria-label="Tap Baba to hear him"
              >
                <BabaAvatar />
                <span>🔊 Tap me!</span>
              </button>
              <div className="baba-bubble" key={babaTick}>
                <p className="baba-te">{baba.te}</p>
                <p className="baba-en">{baba.en}</p>
              </div>
            </div>
          </section>

          {invited && joinCode && (
            <div className="invite-banner">
              🎉 You were invited to room <b>{joinCode}</b>! Pick your name &amp; fighter, then tap <b>Join Room</b>.
            </div>
          )}

          <section className="panel">
            <label className="field">
              <span>Your fighter name</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value.slice(0, 16))}
                placeholder="e.g. Vishnu"
                maxLength={16}
                autoComplete="nickname"
              />
            </label>
            <h2>Choose your fighter</h2>
            <CharacterSelect characterId={characterId} onSelect={selectCharacter} />
            <div className="room-actions">
              <button type="button" className="primary big baba-mode-btn" onClick={playWithBaba} disabled={busy}>
                🧔 Play with Baba!
              </button>
              <button type="button" className="secondary big" onClick={() => createRoom('friends')} disabled={busy}>
                🏟️ Create Room with Friends
              </button>
              <div className="join-box">
                <input
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8))}
                  placeholder="ROOM CODE"
                  aria-label="Room code"
                />
                <button type="button" className="secondary big" onClick={joinRoom} disabled={busy}>
                  🚪 Join Room
                </button>
              </div>
            </div>
            <p className="hint">
              <b>Play with Baba:</b> Baba himself enters the ring and hunts you first — friends can
              join your Baba room with the code to fight him together (3 humans + Baba).
              Friend rooms hold up to 4 humans; empty slots are filled by clearly-labelled
              server <b>bots</b> when the host starts.
            </p>
          </section>

          <section className="panel controls-help">
            <h2>🎮 Controls</h2>
            <ul>
              <li><kbd>W A S D</kbd> / <kbd>← ↑ ↓ →</kbd> — move</li>
              <li><kbd>Space</kbd> / <kbd>J</kbd> — attack</li>
              <li><kbd>K</kbd> / <kbd>Shift</kbd> — special ability (5s cooldown)</li>
              <li>📱 Mobile: left thumbstick to move, <b>ATK</b> and <b>SP</b> buttons to fight</li>
            </ul>
          </section>
        </main>
      )}

      {screen === 'lobby' && room && (
        <main className="lobby">
          <section className="panel">
            <h1>{room.mode === 'baba' ? '🧔 Play with Baba — Room ' : '🏟️ Room '}
              <span className="room-code">{room.code}</span></h1>
            <div className="invite-row">
              <input readOnly value={inviteLink} aria-label="Invite link" onFocus={(e) => e.target.select()} />
              <button type="button" className="secondary" onClick={copyInvite}>
                {copied ? '✅ Copied!' : '🔗 Copy invite link'}
              </button>
            </div>
            <div className="baba-row compact">
              <BabaAvatar />
              <div className="baba-bubble" key={babaTick}>
                <p className="baba-te">{baba.te}</p>
                <p className="baba-en">{baba.en}</p>
              </div>
            </div>

            <h2>Fighters ({room.players.length}/{room.mode === 'baba' ? 3 : 4} humans
              {room.mode === 'baba' ? ' + Baba' : ''})</h2>
            <ul className="player-list">
              {room.players.map((p) => {
                const c = characterById(p.characterId);
                return (
                  <li key={p.id} style={{ '--fighter': c.css }}>
                    <span className="player-emoji">{c.emoji}</span>
                    <span className="player-name">
                      {p.name}{p.id === myId ? ' (You)' : ''}{p.host ? ' 👑 Host' : ''}
                    </span>
                    <span className="player-char">{c.name}</span>
                    <span className={p.ready ? 'ready yes' : 'ready'}>{p.ready ? '✅ Ready' : '⏳ Not ready'}</span>
                  </li>
                );
              })}
              {room.mode === 'baba' && (
                <li className="baba-card" style={{ '--fighter': BABA_CHARACTER.css }}>
                  <span className="player-emoji">{BABA_CHARACTER.emoji}</span>
                  <span className="player-name">★ Baba ★</span>
                  <span className="player-char">{BABA_CHARACTER.title} — Ready to fight you!</span>
                  <span className="ready yes">✅ Ready</span>
                </li>
              )}
              {Array.from({ length: Math.max(0, 4 - room.players.length - (room.mode === 'baba' ? 1 : 0)) }).map((_, i) => (
                <li key={`bot-slot-${i}`} className="bot-slot">
                  <span className="player-emoji">🤖</span>
                  <span className="player-name">Empty slot</span>
                  <span className="player-char">A bot will fill this slot at start</span>
                </li>
              ))}
            </ul>

            <h2>Change fighter</h2>
            <CharacterSelect characterId={me?.characterId || characterId} onSelect={selectCharacter} />

            <div className="room-actions">
              <button
                type="button"
                className="secondary big"
                onClick={() => socketRef.current?.emit('setReady', { ready: !me?.ready })}
              >
                {me?.ready ? '↩️ Not ready' : '✅ I’m ready'}
              </button>
              {isHost ? (
                <button
                  type="button"
                  className="primary big"
                  onClick={() => socketRef.current?.emit('startGame')}
                >
                  {room.mode === 'baba' ? '🧔 Fight Baba!' : '⚔️ Start Battle'}
                </button>
              ) : (
                <p className="hint">Waiting for the host to start… Baba is warming up his voice. 🎤</p>
              )}
              <button type="button" className="ghost" onClick={leaveRoom}>Leave room</button>
            </div>
          </section>
        </main>
      )}

      {screen === 'game' && (
        <main className="game">
          <div className="hud">
            {(gameState?.fighters || []).map((f) => {
              const c = characterById(f.characterId);
              const ratio = Math.max(0, f.hp / f.maxHp);
              return (
                <div key={f.id} className={`hud-card${f.alive ? '' : ' dead'}${f.id === myId ? ' me' : ''}`} style={{ '--fighter': c.css }}>
                  <div className="hud-name">
                    {c.emoji} {f.name}{f.id === myId ? ' (You)' : ''}{f.isBot && !f.isBaba ? ' 🤖' : ''}
                  </div>
                  <div className="hud-hp"><div style={{ width: `${ratio * 100}%` }} /></div>
                  <div className="hud-hp-text">{f.alive ? `${f.hp} / ${f.maxHp} HP` : '💀 Eliminated'}</div>
                </div>
              );
            })}
          </div>

          <div className="arena-wrap">
            <div ref={phaserParentRef} className="phaser-parent" />
            <div className="baba-overlay">
              <BabaAvatar />
              <div className="baba-bubble" key={babaTick}>
                <p className="baba-te">{baba.te}</p>
                <p className="baba-en">{baba.en}</p>
              </div>
            </div>
            {myFighter && (
              <div className="special-meter" title="Special cooldown">
                ✨ Special {myFighter.specialCd > 0
                  ? `${Math.ceil(myFighter.specialCd * 5)}s`
                  : 'READY! (K)'}
                <div className="special-track">
                  <div style={{ width: `${(1 - myFighter.specialCd) * 100}%` }} />
                </div>
              </div>
            )}

            {gameState?.state === 'finished' && winner && (
              <div className="winner-modal" role="dialog" aria-label="Winner announcement">
                <div className="winner-card">
                  <div className="trophy">🏆</div>
                  <h1>{winner.id === myId ? '🎉 YOU WIN!' : `${winner.name} WINS!`}</h1>
                  <p>
                    {characterById(winner.characterId).emoji} {characterById(winner.characterId).name}
                    {winner.isBot && !winner.isBaba ? ' (Bot)' : ''} is the last fighter standing!
                  </p>
                  <div className="baba-row compact">
                    <BabaAvatar />
                    <div className="baba-bubble">
                      <p className="baba-te">{baba.te}</p>
                      <p className="baba-en">{baba.en}</p>
                    </div>
                  </div>
                  <p className="hint">
                    Rematch votes: {room?.rematchVotes ?? 0}/{room?.humanCount ?? 1} humans
                  </p>
                  <div className="room-actions">
                    <button
                      type="button"
                      className="primary big"
                      onClick={() => socketRef.current?.emit('rematchVote', {})}
                    >
                      🔁 Vote Rematch
                    </button>
                    {isHost && (
                      <button
                        type="button"
                        className="secondary big"
                        onClick={() => socketRef.current?.emit('rematchVote', { force: true })}
                      >
                        👑 Host: start rematch now
                      </button>
                    )}
                    <button type="button" className="ghost" onClick={leaveRoom}>Leave room</button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="touch-controls">
            <div
              className="joystick"
              role="application"
              aria-label="Movement joystick"
              onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); joystickPointer(e); }}
              onPointerMove={(e) => { if (e.buttons) joystickPointer(e); }}
              onPointerUp={joystickEnd}
              onPointerCancel={joystickEnd}
            >
              <div className="joystick-knob" style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} />
            </div>
            <div className="touch-buttons">
              <button
                type="button"
                className="touch-btn sp"
                onPointerDown={(e) => { e.preventDefault(); socketRef.current?.emit('special'); }}
              >SP ✨</button>
              <button
                type="button"
                className="touch-btn atk"
                onPointerDown={(e) => { e.preventDefault(); socketRef.current?.emit('attack'); }}
              >ATK ⚔️</button>
            </div>
          </div>

          <div className="game-footer">
            <span className="hint">WASD/arrows move · Space/J attack · K/Shift special · Room {room?.code}</span>
            <button type="button" className="ghost" onClick={leaveRoom}>Leave</button>
          </div>
        </main>
      )}

      <footer className="footer">
        BATTLE ARENA — original fighters, original Baba dialogue, zero borrowed assets. Made for friendly rematches. 🤝
      </footer>
    </div>
  );
}

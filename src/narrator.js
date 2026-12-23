// Funny Telugu-speaking Baba: original dialogue, spoken in FIRST PERSON —
// Baba talks directly to you ("నా దెబ్బ ఎలా ఉంది?"), never about himself in
// third person like a narrator (no "Baba chusthunadu / Baba is watching").
//
// Voice: original recorded-style clips in /public/voice/<line-id>.mp3,
// generated for this game in a funny, energetic Indian masculine Telugu
// voice. If a clip cannot play, a tuned te-IN speechSynthesis fallback speaks
// the same line. Sound effects are procedural WebAudio. No audio, dialogue or
// art is copied from any other game or website.

export const BABA_LINES = {
  welcome: [
    { id: 'welcome1', te: 'అరే బాబూ! బ్యాటిల్ అరీనాకు స్వాగతం! నేనే బాబాని, నాతో కొట్లాడతావా, స్నేహితులతో ఆడతావా?', en: 'Welcome to Battle Arena! I am Baba — fight me, or play with friends?' },
  ],
  tapBaba: [
    { id: 'tap1', te: 'సౌండ్ పెంచు బాబూ! నేను మాట్లాడతాను, నువ్వు కొట్టాలి!', en: 'Turn the sound up! I talk, you fight!' },
    { id: 'tap2', te: 'హా హా! నా గొంతు విన్నావా? ఇక రింగులోకి దిగు, ధైర్యం చూపించు!', en: 'Ha ha! Heard my voice? Now get in the ring and show your courage!' },
  ],
  lobby: [
    { id: 'lobby1', te: 'రూమ్ రెడీ బాబూ! స్నేహితులను పిలువు, లేకపోతే బాట్లతోనే ఆడుకో!', en: 'Room is ready! Invite friends, or play with the bots!' },
  ],
  babaLobby: [
    { id: 'babaLobby1', te: 'నేను రెడీ బాబూ! స్నేహితులను కూడా పిలువు, అందరూ కలిసి నన్ను కొట్టండి, చూద్దాం!', en: 'I am ready! Invite friends too — all of you together, try to beat me!' },
  ],
  join: [
    { id: 'join1', te: 'వచ్చేశావా బాబూ! టీ కప్పు పక్కన పెట్టేశాను, ఇక ఆట మొదలు!', en: 'You made it! I have put my tea down — let the game begin!' },
  ],
  start: [
    { id: 'start1', te: 'మొదలైంది రా! నలుగురు, ఒక్కడే విజేత! ఎవరు గెలుస్తారో చూద్దాం!', en: 'It begins! Four fighters, one winner. Let us see who wins!' },
    { id: 'start2', te: 'అందరూ రెడీనా? నా ఆశీర్వాదం అందరికీ, కానీ గెలుపు ఒక్కరికే!', en: 'Everyone ready? My blessings for all, victory for one!' },
  ],
  babaStart: [
    { id: 'babaStart1', te: 'అరే! నేను రింగులోకి దిగేశాను! నన్ను కొట్టే ధైర్యం ఉందా నీకు?', en: 'Hey! I have entered the ring! Do you have the courage to hit me?' },
    { id: 'babaStart2', te: 'రా రా! నా దెబ్బ రుచి చూస్తావా? పారిపోకు బాబూ!', en: 'Come, come! Want a taste of my hit? Do not run away!' },
  ],
  fight: [
    { id: 'fight1', te: 'కొట్టండి రా కొట్టండి! ధైర్యం ఉంటే చాలు, దెబ్బలు వాటంతట అవే వస్తాయి!', en: 'Fight! Courage is enough, the hits will follow!' },
  ],
  firstHit: [
    { id: 'firstHit1', te: 'అయ్యో! మొదటి దెబ్బ పడింది! దంత వైద్యుడికి ఫోన్ చేయాలా బాబూ?', en: 'Ouch! First hit landed! Shall I call a dentist?' },
  ],
  babaHit: [
    { id: 'babaHit1', te: 'హా హా! నా దెబ్బ ఎలా ఉంది? ఇంకా కావాలా?', en: 'Ha ha! How was my hit? Want more?' },
    { id: 'babaHit2', te: 'తీసుకో బాబూ! నా పంచ్ అంటే ఇదే మరి!', en: 'Take that! That is my punch for you!' },
  ],
  babaTaunt: [
    { id: 'babaTaunt1', te: 'ఏంటి బాబూ, అలసిపోయావా? నేను ఇంకా ఫ్రెష్ గానే ఉన్నాను!', en: 'What, tired already? I am still fresh!' },
    { id: 'babaTaunt2', te: 'పారిపోతున్నావా? రింగు చిన్నది బాబూ, నేను వచ్చేస్తున్నాను!', en: 'Running away? The ring is small — I am coming!' },
    { id: 'babaTaunt3', te: 'నీ దెబ్బలు నాకు దోమ కాటులా ఉన్నాయి! గట్టిగా కొట్టు!', en: 'Your hits feel like mosquito bites to me! Hit harder!' },
  ],
  babaLow: [
    { id: 'babaLow1', te: 'అయ్యో! నాకు దెబ్బలు బాగా తగిలాయి! అయినా నేను వదలను బాబూ!', en: 'Ouch! I have taken heavy hits! Still, I will not give up!' },
  ],
  lowHealth: [
    { id: 'lowHealth1', te: 'నీ ఆరోగ్యం తగ్గింది బాబూ! ధైర్యం మాత్రం తగ్గొద్దు, గట్టిగా నిలబడు!', en: 'Your health is low! Keep your courage up and stand strong!' },
  ],
  elimination: [
    { id: 'elimination1', te: 'ఒకరు బయటకు! మిగతా వాళ్ళు, నేను చెబుతున్నాను, జాగ్రత్త!', en: 'One fighter is out! The rest of you — I am telling you, be careful!' },
    { id: 'elimination2', te: 'అయ్యో పాపం! నీ ఆట ముగిసింది, కానీ నీ గౌరవం మిగిలింది బాబూ!', en: 'Oh no! Your battle ends, but your honour remains!' },
  ],
  babaDown: [
    { id: 'babaDown1', te: 'అయ్యో! నన్ను పడగొట్టేశావా? నీ ధైర్యానికి నా సలాం బాబూ!', en: 'Oh! You knocked me down? My salute to your courage!' },
  ],
  winner: [
    { id: 'winner1', te: 'నువ్వే ఛాంపియన్ బాబూ! నా ఆశీర్వాదం ప్లస్ నీ పంచ్, అదే రహస్యం!', en: 'You are the champion! My blessing plus your punch — that is the secret!' },
  ],
  babaWin: [
    { id: 'babaWin1', te: 'నేనే ఛాంపియన్! హా హా! నాతో ఆడినందుకు ధన్యవాదాలు బాబూ!', en: 'I am the champion! Ha ha! Thank you for playing with me!' },
  ],
  rematch: [
    { id: 'rematch1', te: 'మళ్లీ ఆడదామా? పగ తీర్చుకోవడానికి ఇదే సరైన సమయం బాబూ!', en: 'Shall we play again? Perfect time for revenge!' },
  ],
  rematchVote: [
    { id: 'rematchVote1', te: 'ఒకరు మళ్లీ ఆడదామన్నారు! మిగతా వాళ్ళు ఏమంటారు, నేను వింటున్నాను!', en: 'Someone wants a rematch! What do the rest say? I am listening!' },
  ],
  hostTransfer: [
    { id: 'hostTransfer1', te: 'హోస్ట్ మారాడు బాబూ! కొత్త రాజు, పాత అరీనా, నేను మాత్రం అదే!', en: 'New host! New king, same arena — and I am still the same!' },
  ],
};

export function pickLine(type) {
  const lines = BABA_LINES[type] || BABA_LINES.welcome;
  return lines[Math.floor(Math.random() * lines.length)];
}

export function allBabaLines() {
  return Object.values(BABA_LINES).flat();
}

/* ------------------------------------------------------ Baba voice clips */
let lastSpokenAt = 0;
let currentClip = null;

function speakFallback(text) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'te-IN';
    utterance.rate = 1.05;
    utterance.pitch = 0.8;
    utterance.volume = 1;
    const voices = window.speechSynthesis.getVoices();
    const telugu = voices.find((v) => v.lang?.toLowerCase().startsWith('te'))
      || voices.find((v) => v.lang?.toLowerCase().startsWith('hi'));
    if (telugu) utterance.voice = telugu;
    window.speechSynthesis.speak(utterance);
  } catch {
    /* Speech is a bonus; the on-screen bubble always works. */
  }
}

// Play Baba's recorded clip for a line; fall back to te-IN speech synthesis
// only if the clip cannot play (offline cache miss, autoplay policy, ...).
export function speakLine(line, enabled) {
  if (!enabled || !line || typeof window === 'undefined') return;
  const now = Date.now();
  if (now - lastSpokenAt < 900) return; // don't talk over himself
  lastSpokenAt = now;
  try {
    if (currentClip) { currentClip.pause(); currentClip.currentTime = 0; }
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    const clip = new Audio(`/voice/${line.id}.mp3`);
    clip.volume = 1;
    currentClip = clip;
    clip.play().catch(() => speakFallback(line.te));
  } catch {
    speakFallback(line.te);
  }
}

// Backwards-compatible helper (text only, no clip id).
export function speakTelugu(text, enabled) {
  if (!enabled) return;
  const line = allBabaLines().find((l) => l.te === text);
  if (line) speakLine(line, enabled);
  else speakFallback(text);
}

/* ---------------------------------------------------------- WebAudio SFX */
let audioCtx = null;
function ctx() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function tone({ freq = 440, end = null, type = 'sine', dur = 0.15, vol = 0.18, delay = 0 }) {
  const ac = ctx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (end) osc.frequency.exponentialRampToValueAtTime(Math.max(30, end), t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export function playSfx(kind, enabled) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    switch (kind) {
      case 'click': tone({ freq: 660, type: 'triangle', dur: 0.07, vol: 0.1 }); break;
      case 'hit': tone({ freq: 220, end: 70, type: 'square', dur: 0.12, vol: 0.16 }); break;
      case 'slash': tone({ freq: 900, end: 240, type: 'sawtooth', dur: 0.1, vol: 0.06 }); break;
      case 'special':
        tone({ freq: 180, end: 720, type: 'sawtooth', dur: 0.28, vol: 0.14 });
        tone({ freq: 90, end: 45, type: 'sine', dur: 0.35, vol: 0.22, delay: 0.05 });
        break;
      case 'elimination':
        tone({ freq: 520, end: 130, type: 'triangle', dur: 0.45, vol: 0.18 });
        break;
      case 'countdown': tone({ freq: 440, type: 'triangle', dur: 0.12, vol: 0.14 }); break;
      case 'fight':
        tone({ freq: 523, type: 'triangle', dur: 0.14, vol: 0.16 });
        tone({ freq: 784, type: 'triangle', dur: 0.22, vol: 0.16, delay: 0.12 });
        break;
      case 'win':
        [523, 659, 784, 1047].forEach((f, i) =>
          tone({ freq: f, type: 'triangle', dur: 0.24, vol: 0.16, delay: i * 0.14 }));
        break;
      default: break;
    }
  } catch {
    /* ignore audio errors */
  }
}

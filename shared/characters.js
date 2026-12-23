// Shared by the React client and the Node server so stats can never drift apart.
// All characters, names and abilities are original creations for BATTLE ARENA.
export const ARENA = { width: 960, height: 600, cx: 480, cy: 300, radius: 262 };

export const CHARACTERS = [
  {
    id: 'veerudu',
    name: 'Veerudu',
    title: 'The Balanced Blaze',
    telugu: 'వీరుడు',
    emoji: '🔥',
    color: 0xff7a29,
    css: '#ff7a29',
    accent: '#ffd166',
    hp: 125,
    speed: 225,
    damage: 13,
    specialName: 'Agni Dash',
    specialDesc: 'Dashes forward and bursts flames around you.',
    blurb: 'All-round fighter. No weakness, plenty of swag.',
  },
  {
    id: 'meena',
    name: 'Merupu Meena',
    title: 'The Lightning Leaf',
    telugu: 'మెరుపు మీనా',
    emoji: '⚡',
    color: 0x22d3ee,
    css: '#22d3ee',
    accent: '#fef08a',
    hp: 98,
    speed: 292,
    damage: 10,
    specialName: 'Minnal Spin',
    specialDesc: 'A blinding spin that zaps everyone nearby.',
    blurb: 'Fastest feet in the arena. Catch her if you can.',
  },
  {
    id: 'kittu',
    name: 'Konda Kittu',
    title: 'The Mountain',
    telugu: 'కొండ కిట్టు',
    emoji: '🪨',
    color: 0x4ade80,
    css: '#4ade80',
    accent: '#bbf7d0',
    hp: 175,
    speed: 178,
    damage: 17,
    specialName: 'Bhoomi Shake',
    specialDesc: 'Slams the ground — huge knockback all around.',
    blurb: 'Slow, enormous, and very hard to move. Literally.',
  },
  {
    id: 'nila',
    name: 'Neeli Nila',
    title: 'The Moon Mage',
    telugu: 'నీలి నీలా',
    emoji: '🌙',
    color: 0xa78bfa,
    css: '#a78bfa',
    accent: '#f5d0fe',
    hp: 108,
    speed: 238,
    damage: 12,
    specialName: 'Chandra Wave',
    specialDesc: 'A moon-wave that hits in a wide ring.',
    blurb: 'Graceful, mysterious, and quietly devastating.',
  },
];

// Baba himself: not selectable on the character grid — he enters the ring as
// the star opponent in "Play with Baba!" mode (and friends can join that room
// to fight him together). Original character, drawn procedurally in Phaser:
// orange robe, white beard, pink turban.
export const BABA_CHARACTER = {
  id: 'baba',
  name: 'Baba',
  title: 'The Akhada Master',
  telugu: 'బాబా',
  emoji: '🧔',
  color: 0xf97316,
  css: '#f97316',
  accent: '#fbcfe8',
  hp: 155,
  speed: 248,
  damage: 16,
  specialName: 'Baba Dhamaka',
  specialDesc: 'A joyful shockwave that sends everyone flying.',
  blurb: 'Ready to fight you!',
};

export const ALL_CHARACTERS = [...CHARACTERS, BABA_CHARACTER];

export const characterById = (id) =>
  ALL_CHARACTERS.find((c) => c.id === id) || CHARACTERS[0];

export const BOT_NAMES = ['Bot Bablu', 'Bot Chitti', 'Bot Rocket', 'Bot Pappu'];

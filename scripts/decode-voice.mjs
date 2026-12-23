// Voice clips are stored in the repo as base64 text (.mp3.b64) so the
// project can be pushed through text-only tooling. This restores the
// original MP3 files before Vite copies public/ into dist/.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const voiceDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'voice');
// Only the canonical 27 clips of the Muse game; ignore anything else.
const CLIPS = new Set([
  'home0', 'welcome0', 'welcome1', 'join0', 'join1', 'start0', 'start1',
  'hit0', 'hit1', 'special0', 'ko0', 'ko1', 'ring0', 'lowHp0', 'win0',
  'win1', 'rematch0', 'babaStart0', 'babaHit0', 'babaHit1', 'babaHurt0',
  'babaHurt1', 'babaSpecial0', 'babaKo0', 'babaWin0', 'babaTaunt0',
  'babaTaunt1',
]);
let count = 0;
for (const name of readdirSync(voiceDir)) {
  if (!name.endsWith('.mp3.b64') || !CLIPS.has(name.slice(0, -8))) continue;
  const b64 = readFileSync(join(voiceDir, name), 'utf8').replace(/\s+/g, '');
  writeFileSync(join(voiceDir, name.slice(0, -4)), Buffer.from(b64, 'base64'));
  count += 1;
}
console.log(`Decoded ${count} Baba voice clips.`);

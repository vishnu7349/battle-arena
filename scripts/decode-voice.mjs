// Voice clips are stored in the repo as base64 text (.mp3.b64) so the
// project can be pushed through text-only tooling. This restores the
// original MP3 files before Vite copies public/ into dist/.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const voiceDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'voice');
let count = 0;
for (const name of readdirSync(voiceDir)) {
  if (!name.endsWith('.mp3.b64')) continue;
  const b64 = readFileSync(join(voiceDir, name), 'utf8').replace(/\s+/g, '');
  writeFileSync(join(voiceDir, name.slice(0, -4)), Buffer.from(b64, 'base64'));
  count += 1;
}
console.log(`Decoded ${count} Baba voice clips.`);

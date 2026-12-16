// Lantern Hollow — an alpine spot-the-difference game, handed in.
// Copies game/ and screenshots/ beside this file into the output
// directory and writes dossier.json with the kit's buildDossier.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

// The eight scenes on exhibition, in play order, seven differences
// each. The hand-in checks the screenshots against this bill before
// writing the dossier, so a missing cover shot fails loudly here
// instead of at the gate.
const SCENE_EXHIBITION = [
  { scene: 'Village at Dusk', differences: 7, hook: 'bakery awning, church pennant, felled pine' },
  { scene: 'Frozen Lake', differences: 7, hook: 'rose aurora, fox on the ice, cut reeds' },
  { scene: 'Pine Forest Camp', differences: 7, hook: 'owl, campfire, deer at the treeline' },
  { scene: 'Mountain Station', differences: 7, hook: 'signal light, steam, station cat' },
  { scene: 'Night Market', differences: 7, hook: 'lantern tree star, honey jars, shoppers' },
  { scene: 'Observatory Hill', differences: 7, hook: 'ringed planet, comet, dome shutter' },
  { scene: 'Ski Lodge', differences: 7, hook: 'chairlift rider, slalom gates, banner' },
  { scene: 'Waterfall Gorge', differences: 7, hook: 'rainbow, ice curtain, bridge pennant' },
] as const;

const EXPECTED_SCREENSHOTS = [
  '1-cover-village.jpg',
  '2-night-market.jpg',
  '3-zoom-hint.jpg',
  '4-scene-complete.jpg',
] as const;

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const totalDifferences = SCENE_EXHIBITION.reduce((sum, s) => sum + s.differences, 0);
const shotsDir = join(here, 'screenshots');
const presentShots = existsSync(shotsDir) ? readdirSync(shotsDir).sort() : [];
const missingShots = EXPECTED_SCREENSHOTS.filter((name) => !presentShots.includes(name));
if (missingShots.length > 0) {
  console.error(`main.ts: missing screenshots: ${missingShots.join(', ')}`);
  process.exit(1);
}
console.log(
  `Lantern Hollow: ${SCENE_EXHIBITION.length} scenes, ${totalDifferences} differences, `
  + `${presentShots.length} screenshots (${EXPECTED_SCREENSHOTS[0]} is the cover)`,
);
for (const entry of SCENE_EXHIBITION) {
  console.log(`  - ${entry.scene}: ${entry.differences} differences (${entry.hook})`);
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(shotsDir, join(out, 'screenshots'), { recursive: true });

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}

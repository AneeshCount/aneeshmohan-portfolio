#!/usr/bin/env node
/* ════════════════════════════════════════════════════════════════════════
   Work card screenshots: one headless-Chrome capture per live demo in
   src/data.js, saved as public/work/<id>.webp (960x600, ~40-80 kB).

   Run: npm run shots            (all projects with a link)
        npm run shots ridergy    (just the ids named)

   Needs Google Chrome and cwebp (brew install webp). Review every image
   before committing: a demo that was cold-starting or showing a cookie
   wall is better re-captured than shipped.
   ════════════════════════════════════════════════════════════════════════ */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PROJECTS } from '../src/data.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const OUT = join(ROOT, 'public', 'work');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const only = process.argv.slice(2);

mkdirSync(OUT, { recursive: true });
const tmp = mkdtempSync(join(tmpdir(), 'work-shots-'));

for (const p of PROJECTS.filter((x) => x.link && (!only.length || only.includes(x.id)))) {
  const png = join(tmp, `${p.id}.png`);
  try {
    execFileSync(CHROME, [
      '--headless=new', '--disable-gpu', '--hide-scrollbars', '--mute-audio',
      '--window-size=1280,800', '--virtual-time-budget=12000',
      `--screenshot=${png}`, p.link,
    ], { stdio: 'ignore', timeout: 60000 });
    execFileSync('cwebp', ['-quiet', '-q', '72', '-resize', '960', '600', png, '-o', join(OUT, `${p.id}.webp`)]);
    console.log(`  ✓ ${p.id}`);
  } catch (e) {
    console.log(`  ✗ ${p.id}: ${e.message.split('\n')[0]}`);
  }
}
rmSync(tmp, { recursive: true, force: true });

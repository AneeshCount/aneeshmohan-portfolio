#!/usr/bin/env node
/* ════════════════════════════════════════════════════════════════════════
   POST-BUILD CHECKS

   Unit tests run against source. These run against dist, which is what
   actually reaches a-niche.com, and catch the class of defect that only
   exists after bundling and only shows up in production:

     - a page listed in the sitemap that the build never emitted
     - a custom domain that lost its CNAME, taking the site offline
     - a page missing its canonical or consent bootstrap
     - the homepage quietly growing an article-sized bundle again
     - a page shipping an empty root (no prerender), broken JSON-LD,
       or a language page that lost its hreflang alternates

   Run: node scripts/check-build.mjs (after npm run build)
   ════════════════════════════════════════════════════════════════════════ */

import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ARTICLE_IDS } from '../src/insights/meta.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DIST = join(ROOT, 'dist');
const SITE_HOST = 'a-niche.com';

/* Every HTML entry the build is expected to emit, and what it must contain.
   The homepage budget is the important one: the insights teaser reads from
   meta.js so the four languages of article prose stay off the homepage. It
   is a ceiling, not a target, and raising it should be a deliberate act. */
const home = (dir, lang) => ({
  path: `${dir}index.html`, canonical: `https://${SITE_HOST}/${dir}`, budgetKb: 320, prerendered: lang, hreflang: true,
});
const PAGES = [
  home('', 'EN'), home('de/', 'DE'), home('es/', 'ES'), home('fr/', 'FR'),
  ...[['', 'EN'], ['de/', 'DE'], ['es/', 'ES'], ['fr/', 'FR']].flatMap(([dir, lang]) => [
    { path: `${dir}insights/index.html`, canonical: `https://${SITE_HOST}/${dir}insights/`, prerendered: lang, hreflang: true },
    ...ARTICLE_IDS.map((id) => ({
      path: `${dir}insights/${id}/index.html`, canonical: `https://${SITE_HOST}/${dir}insights/${id}/`, prerendered: lang, hreflang: true,
    })),
  ]),
  { path: 'labs/journal/index.html' },
  { path: 'labs/budgeter/index.html' },
  { path: 'labs/gifting/index.html' },
  { path: 'labs/blindr/index.html' },
  { path: 'labs/a2a-sales/index.html' },
];

const failures = [];
const fail = (msg) => failures.push(msg);

if (!existsSync(DIST)) {
  console.error('check-build: dist/ is missing. Run npm run build first.');
  process.exit(1);
}

/* ── Pages ──────────────────────────────────────────────────────────────── */
for (const page of PAGES) {
  const full = join(DIST, page.path);
  if (!existsSync(full)) {
    fail(`${page.path}: not emitted by the build`);
    continue;
  }
  const html = readFileSync(full, 'utf8');

  if (!/<title>[^<]+<\/title>/.test(html)) fail(`${page.path}: no <title>`);
  if (!/name="description"\s+content="[^"]+"/.test(html)) {
    fail(`${page.path}: no meta description`);
  }

  if (page.canonical) {
    const found = html.match(/rel="canonical"\s+href="([^"]+)"/);
    if (!found) fail(`${page.path}: no canonical link`);
    else if (found[1] !== page.canonical) {
      fail(`${page.path}: canonical is ${found[1]}, expected ${page.canonical}`);
    }
    /* Consent Mode must default to denied before GTM loads, or the first
       pageview is recorded without permission. */
    if (!html.includes('GTM-')) fail(`${page.path}: no GTM container`);
    if (!html.includes("'denied'")) fail(`${page.path}: consent defaults are not denied`);
  }

  /* Prerendered: real content in the root, in the language the page claims,
     or crawlers that skip JavaScript (every AI crawler) see nothing. */
  if (page.prerendered) {
    const root = html.match(/<div id="root" data-lang="([A-Z]{2})">([\s\S]*?)<\/div>\s*<\/body>/);
    if (!root) fail(`${page.path}: root is not prerendered`);
    else {
      if (root[1] !== page.prerendered) fail(`${page.path}: rendered in ${root[1]}, expected ${page.prerendered}`);
      if (!/<h1[\s>]/.test(root[2])) fail(`${page.path}: prerendered markup has no <h1>`);
      if (root[2].length < 4000) fail(`${page.path}: prerendered markup is suspiciously short`);
    }
    if (!html.includes(`<html lang="${page.prerendered.toLowerCase()}"`)) fail(`${page.path}: <html lang> does not match`);
  }

  /* Every JSON-LD block must parse; a syntax error silently voids all of it. */
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try { JSON.parse(m[1]); } catch (e) { fail(`${page.path}: JSON-LD does not parse (${e.message})`); }
  }

  if (page.hreflang) {
    for (const l of ['en', 'de', 'es', 'fr', 'x-default']) {
      if (!html.includes(`hreflang="${l}"`)) fail(`${page.path}: missing hreflang ${l}`);
    }
  }

  if (page.budgetKb) {
    const scripts = [...html.matchAll(/<script[^>]+src="([^"]+\.js)"/g)].map((m) => m[1]);
    const preloads = [...html.matchAll(/rel="modulepreload"[^>]+href="([^"]+\.js)"/g)].map((m) => m[1]);
    const bytes = [...new Set([...scripts, ...preloads])]
      .map((src) => join(DIST, src.replace(/^\.?\//, '')))
      .filter((f) => existsSync(f))
      .reduce((sum, f) => sum + statSync(f).size, 0);
    const kb = Math.round(bytes / 1024);
    if (kb > page.budgetKb) {
      fail(`${page.path}: ships ${kb} kB of JS, over the ${page.budgetKb} kB budget`);
    } else {
      console.log(`  ${page.path}: ${kb} kB JS (budget ${page.budgetKb} kB)`);
    }
  }
}

/* ── Hosting files ──────────────────────────────────────────────────────── */
const cname = join(DIST, 'CNAME');
if (!existsSync(cname)) fail('CNAME: missing, the custom domain would drop on deploy');
else if (readFileSync(cname, 'utf8').trim() !== SITE_HOST) {
  fail(`CNAME: points at ${readFileSync(cname, 'utf8').trim()}, expected ${SITE_HOST}`);
}

for (const f of ['robots.txt', 'sitemap.xml', 'favicon.svg', 'og-image.png', 'llms.txt', 'llms-full.txt']) {
  if (!existsSync(join(DIST, f))) fail(`${f}: missing from the build`);
}

/* ── Sitemap points at pages that exist ─────────────────────────────────── */
const sitemapPath = join(DIST, 'sitemap.xml');
if (existsSync(sitemapPath)) {
  const locs = [...readFileSync(sitemapPath, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  if (!locs.length) fail('sitemap.xml: lists no URLs');
  for (const loc of locs) {
    if (!loc.startsWith(`https://${SITE_HOST}/`)) {
      fail(`sitemap.xml: ${loc} is not on ${SITE_HOST}`);
      continue;
    }
    const rel = loc.replace(`https://${SITE_HOST}/`, '');
    const target = join(DIST, rel, rel.endsWith('/') || rel === '' ? 'index.html' : '');
    if (!existsSync(target)) fail(`sitemap.xml: ${loc} has no page in dist (${rel || 'index.html'})`);
  }
}

/* ── Report ─────────────────────────────────────────────────────────────── */
if (!failures.length) {
  console.log(`check-build: ${PAGES.length} pages, hosting files and sitemap all good`);
  process.exit(0);
}

console.error(`\ncheck-build: ${failures.length} problem(s)\n`);
for (const f of failures) console.error(`  ${f}`);
process.exit(1);

#!/usr/bin/env node
/* ════════════════════════════════════════════════════════════════════════
   PRERENDER (runs after `vite build` and `vite build --ssr`)

   The site is a React app, and most crawlers do not run JavaScript: AI
   crawlers (GPTBot, ClaudeBot, PerplexityBot) and link-preview bots never
   do, and Google only gets to it later in a second wave. Before this script
   they all saw an empty <div id="root">. Now every page ships as real HTML
   that React hydrates in place.

   Emits:
     /index.html, /de/, /es/, /fr/        homepage per language, with hreflang
     /insights/, /insights/<id>/          index and one page per article,
     /de/insights/<id>/ …                 in every language
     /sitemap.xml                         every URL, with language alternates
     /llms.txt, /llms-full.txt            plain-text briefs for AI assistants

   Each page gets its own <title>, description, canonical, Open Graph tags
   and JSON-LD, built from the same data the page renders, so the markup can
   never drift from the visible content.
   ════════════════════════════════════════════════════════════════════════ */

import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DIST = join(ROOT, 'dist');
const SSR_DIR = join(ROOT, 'dist-ssr');

const ssr = await import(pathToFileURL(join(SSR_DIR, 'entry-server.js')).href);
const {
  renderHome, renderInsights, uiFor, STR, SEO, PROJECTS, PLATFORMS, SOCIALS,
  getArticles, LANG_PATH, OG_LOCALE, SITE_URL,
} = ssr;

const LANGS = Object.keys(LANG_PATH);
const OG_IMAGE = `${SITE_URL}/og-image.png`;
const BUILD_DATE = new Date().toISOString().slice(0, 10);
const abs = (path) => `${SITE_URL}${path}`;

/* ── Helpers ────────────────────────────────────────────────────────────── */
const esc = (v) => String(v)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* JSON inside <script> must not be able to close the tag. */
const ldJson = (data) => JSON.stringify(data, null, 2).replace(/</g, '\\u003c');

function write(path, content) {
  const full = join(DIST, path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, content);
}

function headBlock({ title, description, canonical, lang, ogType = 'website', alternates = null, jsonLd, extra = '' }) {
  const hreflang = alternates
    ? Object.entries(alternates)
      .map(([l, href]) => `    <link rel="alternate" hreflang="${l}" href="${href}" />`)
      .join('\n') + '\n'
    : '';
  const altLocales = alternates
    ? LANGS.filter((l) => l !== lang).map((l) => `    <meta property="og:locale:alternate" content="${OG_LOCALE[l]}" />`).join('\n') + '\n'
    : '';
  return `    <title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}" />
    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />
    <link rel="canonical" href="${canonical}" />
${hreflang}
    <meta property="og:type" content="${ogType}" />
    <meta property="og:site_name" content="a-niche" />
    <meta property="og:url" content="${canonical}" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(description)}" />
    <meta property="og:locale" content="${OG_LOCALE[lang]}" />
${altLocales}    <meta property="og:image" content="${OG_IMAGE}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="a-niche, AI and software studio" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:site" content="@aniche03" />
    <meta name="twitter:title" content="${esc(title)}" />
    <meta name="twitter:description" content="${esc(description)}" />
    <meta name="twitter:image" content="${OG_IMAGE}" />
${extra}    <script type="application/ld+json">
${ldJson(jsonLd)}
    </script>
`;
}

/* The hero headline is Bodoni and the body copy Inter: preloading those two
   faces lets the first paint use them instead of waiting for the CSS to be
   parsed before the font requests even start. Names are content-hashed. */
const assets = readdirSync(join(DIST, 'assets'));
const PRELOAD = ['bodoni-moda-latin-500-normal', 'inter-latin-400-normal']
  .map((face) => assets.find((f) => f.startsWith(face) && f.endsWith('.woff2')))
  .filter(Boolean)
  .map((f) => `    <link rel="preload" href="/assets/${f}" as="font" type="font/woff2" crossorigin />\n`)
  .join('');

function fill(template, { lang, head, body }) {
  const out = template
    .replace(/<html lang="[^"]*"/, `<html lang="${lang.toLowerCase()}"`)
    .replace(/ {4}<!-- seo:start[\s\S]*?<!-- seo:end -->\n/, PRELOAD + head)
    .replace('<div id="root"><!--app--></div>', `<div id="root" data-lang="${lang}">${body}</div>`);
  if (out.includes('<!--app-->') || out.includes('seo:start')) {
    throw new Error('prerender: template markers not found; was index.html edited?');
  }
  return out;
}

/* ── Shared structured data ─────────────────────────────────────────────── */
const ORG_ID = `${SITE_URL}/#org`;
const SITE_ID = `${SITE_URL}/#website`;

function organization(lang) {
  const s = STR[lang];
  return {
    '@type': 'Organization',
    '@id': ORG_ID,
    name: 'a-niche',
    alternateName: 'a-niche studio',
    url: `${SITE_URL}/`,
    logo: { '@type': 'ImageObject', url: `${SITE_URL}/favicon.svg` },
    image: OG_IMAGE,
    description: SEO[lang].description,
    slogan: `${s.hero.h1a} ${s.hero.h1b}${s.hero.ship}`,
    areaServed: 'Worldwide',
    knowsLanguage: ['en', 'de', 'es', 'fr'],
    knowsAbout: [
      'Voice AI agents', 'AI agents', 'Agentic AI', 'AI automation', 'Retrieval-augmented generation',
      'WhatsApp chatbots', 'Large language models', 'Full-stack web development', 'Mobile apps',
      'SaaS development', 'MVP development', ...PLATFORMS,
    ],
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'sales',
      url: `${SITE_URL}${LANG_PATH[lang]}#contact`,
      availableLanguage: ['English', 'German', 'Spanish', 'French'],
    },
    sameAs: SOCIALS.map((x) => x.href),
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: s.wb.eyebrow,
      itemListElement: s.services.map((svc) => ({
        '@type': 'Offer',
        itemOffered: { '@type': 'Service', name: svc.t, description: svc.d, provider: { '@id': ORG_ID } },
      })),
    },
  };
}

function homeGraph(lang) {
  const s = STR[lang];
  const seo = SEO[lang];
  const url = abs(LANG_PATH[lang]);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      organization(lang),
      {
        '@type': 'WebSite',
        '@id': SITE_ID,
        url: `${SITE_URL}/`,
        name: 'a-niche',
        publisher: { '@id': ORG_ID },
        inLanguage: LANGS.map((l) => l.toLowerCase()),
      },
      {
        '@type': 'WebPage',
        '@id': `${url}#webpage`,
        url,
        name: seo.title,
        description: seo.description,
        inLanguage: lang.toLowerCase(),
        isPartOf: { '@id': SITE_ID },
        about: { '@id': ORG_ID },
        primaryImageOfPage: OG_IMAGE,
        dateModified: BUILD_DATE,
      },
      {
        '@type': 'FAQPage',
        '@id': `${url}#faq`,
        inLanguage: lang.toLowerCase(),
        mainEntity: seo.faq.map(({ q, a }) => ({
          '@type': 'Question',
          name: q,
          acceptedAnswer: { '@type': 'Answer', text: a },
        })),
      },
      {
        '@type': 'ItemList',
        '@id': `${url}#work`,
        name: `${s.work.h2a} ${s.work.h2b}`,
        itemListElement: PROJECTS.map((p, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          item: {
            '@type': 'CreativeWork',
            name: p.name,
            ...(p.link ? { url: p.link } : {}),
            description: s.projects[i]?.blurb,
            keywords: p.tech.join(', '),
            creator: { '@id': ORG_ID },
          },
        })),
      },
    ],
  };
}

/* ── Homepage, once per language ────────────────────────────────────────── */
const homeTemplate = readFileSync(join(DIST, 'index.html'), 'utf8');
const homeAlternates = {
  ...Object.fromEntries(LANGS.map((l) => [l.toLowerCase(), abs(LANG_PATH[l])])),
  'x-default': abs('/'),
};

for (const lang of LANGS) {
  const seo = SEO[lang];
  const head = headBlock({
    title: seo.title,
    description: seo.description,
    canonical: abs(LANG_PATH[lang]),
    lang,
    alternates: homeAlternates,
    jsonLd: homeGraph(lang),
  });
  const html = fill(homeTemplate, { lang, head, body: renderHome(lang) });
  write(join(LANG_PATH[lang].slice(1), 'index.html'), html);
}

/* ── Insights: index and one page per article, in every language ────────
   The articles are fully translated, so each language gets its own URLs
   (/insights/…, /de/insights/…) with hreflang between the translations,
   rather than one English page that only switches language after load. */
const insightsTemplate = readFileSync(join(DIST, 'insights', 'index.html'), 'utf8');
const articles = getArticles('EN');
const insightsPath = (lang, id) => `${LANG_PATH[lang]}insights/${id ? `${id}/` : ''}`;
const blogUrl = abs(insightsPath('EN'));
const alternatesFor = (id) => ({
  ...Object.fromEntries(LANGS.map((l) => [l.toLowerCase(), abs(insightsPath(l, id))])),
  'x-default': abs(insightsPath('EN', id)),
});

const crumbs = (items) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })),
});

const postLd = (a, lang) => {
  const url = abs(insightsPath(lang, a.id));
  return {
    '@type': 'BlogPosting',
    '@id': `${url}#article`,
    headline: a.title,
    description: a.deck,
    url,
    mainEntityOfPage: url,
    datePublished: a.date,
    dateModified: a.date,
    inLanguage: lang.toLowerCase(),
    articleSection: a.tag,
    timeRequired: `PT${a.readMins}M`,
    image: OG_IMAGE,
    author: { '@id': ORG_ID },
    publisher: { '@id': ORG_ID },
    isPartOf: { '@id': `${abs(insightsPath(lang))}#blog` },
    ...(lang !== 'EN' ? { translationOfWork: { '@id': `${abs(insightsPath('EN', a.id))}#article` } } : {}),
  };
};

const orgRef = { '@type': 'Organization', '@id': ORG_ID, name: 'a-niche', url: `${SITE_URL}/`, logo: `${SITE_URL}/favicon.svg` };
const homeCrumb = (lang) => ['a-niche', abs(LANG_PATH[lang])];
let insightsPages = 0;

for (const lang of LANGS) {
  const ui = uiFor(lang);
  const list = getArticles(lang);
  const indexUrl = abs(insightsPath(lang));

  const head = headBlock({
    title: lang === 'EN'
      ? 'Insights · Why AI projects fail and what a head start buys · a-niche'
      : `Insights · ${ui.kicker} · a-niche`,
    description: lang === 'EN'
      ? 'Field notes from shipping AI into production: why most companies get no results from AI, and the compounding cost of being late to it. Written by the a-niche studio.'
      : ui.intro,
    canonical: indexUrl,
    lang,
    alternates: alternatesFor(null),
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        orgRef,
        {
          '@type': 'Blog',
          '@id': `${indexUrl}#blog`,
          name: 'a-niche Insights',
          url: indexUrl,
          description: ui.intro,
          inLanguage: lang.toLowerCase(),
          publisher: { '@id': ORG_ID },
          blogPost: list.map((a) => postLd(a, lang)),
        },
        crumbs([homeCrumb(lang), ['Insights', indexUrl]]),
      ],
    },
  });
  write(join(insightsPath(lang).slice(1), 'index.html'), fill(insightsTemplate, { lang, head, body: renderInsights(lang) }));
  insightsPages += 1;

  for (const a of list) {
    const url = abs(insightsPath(lang, a.id));
    const words = a.blocks.map((b) => [].concat(b.v).join(' ')).join(' ').split(/\s+/).length;
    const articleHead = headBlock({
      title: `${a.title} · a-niche`,
      description: a.deck,
      canonical: url,
      lang,
      ogType: 'article',
      alternates: alternatesFor(a.id),
      extra: `    <meta property="article:published_time" content="${a.date}" />\n    <meta property="article:section" content="${esc(a.tag)}" />\n`,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          orgRef,
          { ...postLd(a, lang), wordCount: words },
          crumbs([homeCrumb(lang), ['Insights', indexUrl], [a.title, url]]),
        ],
      },
    });
    write(join(insightsPath(lang, a.id).slice(1), 'index.html'), fill(insightsTemplate, { lang, head: articleHead, body: renderInsights(lang, a.id) }));
    insightsPages += 1;
  }
}

/* ── sitemap.xml ────────────────────────────────────────────────────────── */
const altLinks = Object.entries(homeAlternates)
  .map(([l, href]) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${href}" />`)
  .join('\n');
const urls = [
  ...LANGS.map((l) => ({ loc: abs(LANG_PATH[l]), lastmod: BUILD_DATE, priority: l === 'EN' ? '1.0' : '0.9', alts: altLinks })),
  ...[null, ...articles.map((a) => a.id)].flatMap((id) => {
    const alts = Object.entries(alternatesFor(id))
      .map(([l, href]) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${href}" />`)
      .join('\n');
    const lastmod = id ? articles.find((a) => a.id === id).date : articles.map((a) => a.date).sort().at(-1);
    return LANGS.map((l) => ({ loc: abs(insightsPath(l, id)), lastmod, priority: '0.8', alts }));
  }),
  { loc: abs('/labs/journal/'), priority: '0.4' },
  { loc: abs('/labs/budgeter/'), priority: '0.5' },
  { loc: abs('/labs/gifting/'), priority: '0.5' },
  { loc: abs('/labs/blindr/'), priority: '0.5' },
  { loc: abs('/labs/a2a-sales/'), priority: '0.5' },
];
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.map((u) => `  <url>
    <loc>${u.loc}</loc>${u.lastmod ? `\n    <lastmod>${u.lastmod}</lastmod>` : ''}
    <priority>${u.priority}</priority>${u.alts ? `\n${u.alts}` : ''}
  </url>`).join('\n')}
</urlset>
`);

/* ── llms.txt (https://llmstxt.org) ─────────────────────────────────────── */
const en = STR.EN;
const projectLines = PROJECTS.map((p, i) => {
  const name = p.link ? `[${p.name}](${p.link})` : p.name;
  return `- ${name}: ${en.projects[i]?.tag}. ${en.projects[i]?.blurb}`;
});

const llms = `# a-niche

> ${SEO.EN.description}

a-niche is a senior-led AI and software studio working with clients worldwide. Every project is led end to end by a senior engineer, billed per shipped milestone, and handed over with full source code and IP.

## Services
${en.services.map((x) => `- ${x.t}: ${x.d}`).join('\n')}
- ${en.audit.h} ${en.audit.p}

## Selected work
${projectLines.join('\n')}

## How we work
${en.trust.map((x) => `- ${x.t}: ${x.d}`).join('\n')}

## FAQ
${SEO.EN.faq.map((x) => `### ${x.q}\n${x.a}`).join('\n\n')}

## Pages
- [Home](${abs('/')}): services, work, live voice and ops agent demos, contact
- [Deutsch](${abs('/de/')}), [Español](${abs('/es/')}), [Français](${abs('/fr/')})
- [Insights](${blogUrl}): field notes from shipping AI into production
${articles.map((a) => `- [${a.title}](${abs(insightsPath('EN', a.id))}): ${a.deck}`).join('\n')}
- Insights in [Deutsch](${abs('/de/insights/')}), [Español](${abs('/es/insights/')}), [Français](${abs('/fr/insights/')})
- Live labs: [Voice Journal](${abs('/labs/journal/')}), [AI Budgeter](${abs('/labs/budgeter/')}), [GiftingAI](${abs('/labs/gifting/')}), [Blindr](${abs('/labs/blindr/')}), [AI-to-AI Sales & Marketing](${abs('/labs/a2a-sales/')})
- [Full text for language models](${abs('/llms-full.txt')})

## Contact
- Project enquiries: ${abs('/#contact')}
${SOCIALS.map((x) => `- ${x.label}: ${x.href}`).join('\n')}
`;
write('llms.txt', llms);

const blockText = (b) => {
  if (b.t === 'h') return `\n## ${b.v}\n`;
  if (b.t === 'quote') return `> ${b.v}\n`;
  if (b.t === 'ul') return b.v.map((x) => `- ${x}`).join('\n') + '\n';
  if (b.t === 'ol') return b.v.map((x, i) => `${i + 1}. ${x}`).join('\n') + '\n';
  return `${b.v}\n`;
};
const full = `${llms}
---

# Insights, full text

${articles.map((a) => `# ${a.title}

Published ${a.date} by a-niche · ${a.readMins} min read · ${abs(insightsPath('EN', a.id))}

${a.deck}

${a.blocks.map(blockText).join('\n')}`).join('\n---\n\n')}`;
write('llms-full.txt', full);

rmSync(SSR_DIR, { recursive: true, force: true });
console.log(`prerender: ${LANGS.length} home pages, ${insightsPages} insights pages, sitemap, llms.txt`);

import { renderToString } from 'react-dom/server';
import { setHydrating } from './hydration.js';
import { Root } from './boot.jsx';
import App from './App.jsx';
import Insights from './insights/Insights.jsx';

/* ════════════════════════════════════════════════════════════════════════
   Build-time renderer, used only by scripts/prerender.mjs. Never shipped.

   Renders with the hydration flag on, so device-dependent hooks answer the
   way they will on the client's first (hydrating) pass. The language is
   passed in rather than detected, since there is no URL here.
   ════════════════════════════════════════════════════════════════════════ */

const withLang = (lang, page) => <Root page={page} lang={lang} />;

export function renderHome(lang) {
  setHydrating(true);
  return renderToString(withLang(lang, <App />));
}

/* `location` is faked per article so the reader picks the right one. */
export function renderInsights(lang, articleId = null) {
  setHydrating(true);
  const real = globalThis.window;
  const prefix = lang === 'EN' ? '' : `/${lang.toLowerCase()}`;
  globalThis.window = { location: { pathname: `${prefix}/insights/${articleId ? `${articleId}/` : ''}`, hash: '', search: '' } };
  try {
    return renderToString(withLang(lang, <Insights />));
  } finally {
    if (real === undefined) delete globalThis.window;
    else globalThis.window = real;
  }
}

export { STR } from './i18n.jsx';
export { SEO } from './seo.js';
export { PROJECTS, PLATFORMS, SOCIALS } from './data.js';
export { getArticles, getArticle, ARTICLE_IDS, uiFor } from './insights/articles.js';
export { LANG_PATH, OG_LOCALE, SITE_URL } from './config.js';

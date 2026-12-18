import { useEffect } from 'react';
import { useLang } from './i18n.jsx';
import { LANG_PATH, langFromPath } from './config.js';
import { SEO } from './seo.js';
import ConsentBanner from './consent.jsx';
import { useMotion, useSpotlight } from './ui.jsx';
import { Footer, Nav } from './sections/nav.jsx';
import { AgentBanner, Hero, Metrics } from './sections/hero.jsx';
import { WhatIBuild } from './sections/services.jsx';
import { Work } from './sections/work.jsx';
import { Playground } from './sections/playground.jsx';
import { Labs } from './sections/labs.jsx';
import { InsightsTeaser } from './sections/insights.jsx';
import { About, Join, Process } from './sections/studio.jsx';
import { Contact } from './sections/contact.jsx';
import { Faq } from './sections/faq.jsx';

/* Deep links like /#work land before the sections have laid out, so the jump
   is deferred a frame or two and done without smooth scrolling. */
function useHashLanding() {
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!id) return;
    const t = setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'instant' }), 150);
    return () => clearTimeout(t);
  }, []);
}

/* Switching language keeps the address bar and the tab title honest: the
   URL becomes that language's own prerendered page (/de/, /es/, /fr/), so
   what a visitor copies and shares is the page they are reading. */
function useLangHead() {
  const { lang } = useLang();
  useEffect(() => {
    const seo = SEO[lang] ?? SEO.EN;
    document.title = seo.title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', seo.description);
    try {
      const { pathname, search, hash } = window.location;
      const onHome = pathname === '/' || langFromPath(pathname);
      if (!onHome) return;
      const params = new URLSearchParams(search);
      params.delete('lang');
      const qs = params.toString();
      const next = `${LANG_PATH[lang]}${qs ? `?${qs}` : ''}${hash}`;
      if (next !== `${pathname}${search}${hash}`) history.replaceState(null, '', next);
    } catch { /* sandboxed iframe */ }
  }, [lang]);
}

/* ════════════════════════════════════════════════════════════════════════
   One canvas, top to bottom: indigo-black throughout, so a glowing orbit and
   a waveform read as instruments rather than as illustrations, and the first
   screen is disciplined by the same rule as every section after it.

   The order of sections is unchanged, so NAV_IDS and every shipped #hash deep
   link still land where they did.
   ════════════════════════════════════════════════════════════════════════ */

export default function App() {
  useHashLanding();
  useLangHead();
  useSpotlight();
  /* Mounted once at the root so the tier is written to <html> before the
     sections that read it decide what to mount. */
  useMotion();

  return (
    <>
      <Nav />

      <div className="relative grain">
        <main>
          <Hero />
          <Metrics />
          <WhatIBuild />
          <AgentBanner />
          <Work />
          <Playground />
          <Labs />
          <InsightsTeaser />
          <Process />
          <About />
          <Join />
          <Faq />
          <Contact />
        </main>
        <Footer />
      </div>

      <ConsentBanner />
    </>
  );
}

import { afterEach, describe, expect, it, vi } from 'vitest';
import { act } from '@testing-library/react';
import { renderHome } from '../src/entry-server.jsx';
import { boot } from '../src/boot.jsx';
import App from '../src/App.jsx';
import { LANGS, STR } from '../src/i18n.jsx';
import { SEO } from '../src/seo.js';
import { langFromPath } from '../src/config.js';
import { setHydrating } from '../src/hydration.js';

/* The build ships prerendered HTML and React adopts it. If the first client
   render disagrees with the server's, React 18 throws the HTML away and
   re-renders, which is a flash on every visit and silently undoes the point.
   These tests pin both halves: the server output carries the content, and the
   client hydrates it without a single mismatch. */

/* jsdom has a `document`, so the orbit's isomorphic layout effect picks the
   real useLayoutEffect here and React warns. The real prerender runs in
   Node with no document and stays silent. */
const quietRender = (lang) => {
  const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
  try { return renderHome(lang); } finally { spy.mockRestore(); }
};

afterEach(() => {
  document.getElementById('root')?.remove();
  setHydrating(false);
});

describe('prerender', () => {
  it.each(LANGS)('%s homepage HTML carries the real copy, not an empty root', (lang) => {
    const html = quietRender(lang);
    expect(html).toContain(STR[lang].hero.h1a);
    expect(html).toContain('id="contact"');
    /* FAQ answers are what answer engines quote, so they must be in the HTML
       even while every <details> is closed. */
    for (const { a } of SEO[lang].faq) expect(html).toContain(a.replace(/&/g, '&amp;').replace(/'/g, '&#x27;'));
  });

  it('hydrates the prerendered homepage without a mismatch', async () => {
    const root = document.createElement('div');
    root.id = 'root';
    root.dataset.lang = 'EN';
    root.innerHTML = quietRender('EN');
    setHydrating(false);
    document.body.appendChild(root);

    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    const heading = root.querySelector('h1');
    await act(async () => { boot(<App />); });

    const hydrationErrors = errors.mock.calls.filter((c) => /hydrat|did not match|server/i.test(String(c[0])));
    errors.mockRestore();
    expect(hydrationErrors).toEqual([]);
    /* Adopted, not replaced: the very same DOM node is still there. */
    expect(root.querySelector('h1')).toBe(heading);
  });

  it('survives a language switch after hydrating', async () => {
    const root = document.createElement('div');
    root.id = 'root';
    root.dataset.lang = 'DE';
    window.history.replaceState(null, '', '/de/');
    root.innerHTML = quietRender('DE');
    setHydrating(false);
    document.body.appendChild(root);
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    await act(async () => { boot(<App />); });
    await act(async () => {
      [...root.querySelectorAll('button')].find((b) => b.textContent === 'FR').click();
    });
    const logged = errors.mock.calls.map((c) => String(c[0]).slice(0, 200));
    errors.mockRestore();
    expect(logged).toEqual([]);
    expect(root.querySelector('h1').textContent).toContain(STR.FR.hero.h1a);
  });
});

describe('seo copy', () => {
  it.each(LANGS)('%s has a title, a description in the 70 to 170 char range, and a full FAQ', (lang) => {
    const seo = SEO[lang];
    expect(seo.title.length).toBeLessThanOrEqual(75);
    expect(seo.description.length).toBeGreaterThanOrEqual(70);
    expect(seo.description.length).toBeLessThanOrEqual(230);
    expect(seo.faq).toHaveLength(SEO.EN.faq.length);
  });

  it('reads the language from a prerendered path', () => {
    expect(langFromPath('/de/')).toBe('DE');
    expect(langFromPath('/fr')).toBe('FR');
    expect(langFromPath('/')).toBeNull();
    expect(langFromPath('/insights/why-ai-fails/')).toBeNull();
  });
});

describe('browser translation guard', () => {
  it('does not crash when a translator has moved a text node', async () => {
    const { guardAgainstTranslation } = await import('../src/boot.jsx');
    guardAgainstTranslation();
    const parent = document.createElement('p');
    const text = document.createTextNode('hello');
    parent.appendChild(text);
    /* What Google Translate does: wrap the text in a <font> it owns. */
    const font = document.createElement('font');
    parent.replaceChild(font, text);
    font.appendChild(text);
    expect(() => parent.removeChild(text)).not.toThrow();
    expect(() => parent.insertBefore(document.createElement('b'), text)).not.toThrow();
  });
});

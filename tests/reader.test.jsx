import { describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import Insights, { articleIdFrom } from '../src/insights/Insights.jsx';
import { LangProvider } from '../src/i18n.jsx';
import { ARTICLE_IDS, getArticle } from '../src/insights/articles.js';

/* The reader has no router: each article is its own prerendered URL
   (/insights/<id>/), and legacy /insights/#<id> links still resolve. The
   failure mode is "a shared link opens the wrong page", which is exactly
   what these tests pin down. */

const mount = () => render(<LangProvider><Insights /></LangProvider>);

describe('insights reader', () => {
  it('renders the index when there is no hash', () => {
    mount();
    for (const id of ARTICLE_IDS) {
      expect(screen.getByText(getArticle('EN', id).title)).toBeInTheDocument();
    }
  });

  it('opens the article named in the hash', () => {
    window.location.hash = ARTICLE_IDS[0];
    mount();
    const article = getArticle('EN', ARTICLE_IDS[0]);
    expect(screen.getByRole('heading', { level: 1, name: article.title })).toBeInTheDocument();
  });

  it('falls back to the index for an unknown hash instead of rendering nothing', () => {
    window.location.hash = 'not-an-article';
    mount();
    expect(screen.getByText(getArticle('EN', ARTICLE_IDS[1]).title)).toBeInTheDocument();
  });

  it('links every article to its own crawlable URL', () => {
    mount();
    const link = screen.getByText(getArticle('EN', ARTICLE_IDS[0]).title).closest('a');
    expect(link).toHaveAttribute('href', `/insights/${ARTICLE_IDS[0]}/`);
  });

  it('resolves the article from the path first, then a legacy hash', () => {
    expect(articleIdFrom(`/insights/${ARTICLE_IDS[1]}/`, '')).toBe(ARTICLE_IDS[1]);
    expect(articleIdFrom('/insights/', `#${ARTICLE_IDS[0]}`)).toBe(ARTICLE_IDS[0]);
    expect(articleIdFrom('/insights/nope/', '')).toBeNull();
  });

  it('titles the tab after the article being read', async () => {
    window.location.hash = ARTICLE_IDS[1];
    mount();
    await waitFor(() =>
      expect(document.title).toBe(`${getArticle('EN', ARTICLE_IDS[1]).title} · a-niche`)
    );
  });

  it('renders every block of the article body', () => {
    window.location.hash = ARTICLE_IDS[0];
    const { container } = mount();
    const article = getArticle('EN', ARTICLE_IDS[0]);
    const expected = {
      h: article.blocks.filter((b) => b.t === 'h').length,
      quote: article.blocks.filter((b) => b.t === 'quote').length,
      ul: article.blocks.filter((b) => b.t === 'ul').length,
      ol: article.blocks.filter((b) => b.t === 'ol').length,
    };
    expect(container.querySelectorAll('h2')).toHaveLength(expected.h);
    expect(container.querySelectorAll('blockquote')).toHaveLength(expected.quote);
    expect(container.querySelectorAll('ul')).toHaveLength(expected.ul);
    expect(container.querySelectorAll('ol')).toHaveLength(expected.ol);
  });

  it('carries the reader language back to the homepage links', () => {
    localStorage.setItem('lang', 'DE');
    const { container } = mount();
    /* Home in German is the prerendered /de/ page, and the article links
       stay inside the German insights. */
    const hrefs = [...container.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    expect(hrefs).toContain('/de/');
    expect(hrefs).toContain(`/de/insights/${ARTICLE_IDS[0]}/`);
  });

  it('offers the other article as a next read', () => {
    window.location.hash = ARTICLE_IDS[0];
    mount();
    expect(screen.getByText(getArticle('EN', ARTICLE_IDS[1]).title)).toBeInTheDocument();
  });
});

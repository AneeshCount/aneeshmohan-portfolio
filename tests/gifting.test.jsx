import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CATALOGUE, OCCASIONS, REVIEW_BELOW, choose, note, readBrief, split, whyNot } from '../labs/gifting/engine.js';
import { PROJECTS } from '../src/data.js';
import Gifting from '../labs/gifting/main.jsx';

const usd = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
const ask = (brief, extra) => ({ brief, occasion: 'Birthday', budget: 80, days: 7, ...extra });

describe('readBrief', () => {
  it('separates likes from dislikes inside one sentence', () => {
    const r = readBrief('My sister loves hiking and coffee, hates cooking.');
    expect(r.likes.sort()).toEqual(['coffee', 'outdoors']);
    expect(r.dislikes).toEqual(['cooking']);
    expect(r.relation).toBe('family');
  });

  it('hears a limit stated as a trait', () => {
    expect(readBrief('He is sober and plays guitar').avoid).toEqual(['alcohol']);
    expect(readBrief('He is sober and plays guitar').likes).toEqual(['music']);
  });
});

describe('choose', () => {
  it('never breaks the budget, the deadline or a dislike', () => {
    const briefs = ['', 'loves music and art', 'my boss', 'hates coffee, loves books', 'minimalist who likes travel'];
    for (const brief of briefs) for (const occasion of OCCASIONS) for (const budget of [0, 20, 60, 200]) for (const days of [0, 2, 10]) {
      const r = choose({ brief, occasion, budget, days });
      for (const c of [r.pick, ...r.others].filter(Boolean)) {
        expect(c.offer.total).toBeLessThanOrEqual(budget);
        expect(c.offer.days).toBeLessThanOrEqual(days);
        expect(c.gift.tags.some((t) => r.read.dislikes.includes(t))).toBe(false);
        expect(c.offer.total).toBeCloseTo(c.offer.price + c.offer.shipping + c.offer.fee, 2);
      }
      const out = Object.values(r.rejected).reduce((a, b) => a + b, 0);
      expect(out + (r.survivors ?? 0)).toBe(CATALOGUE.length);
    }
  });

  it('picks something the brief asked for and is sure of it', () => {
    const r = choose(ask('My sister loves hiking and coffee'));
    expect(r.pick.matched.length).toBeGreaterThan(0);
    expect(r.confidence).toBeGreaterThanOrEqual(REVIEW_BELOW);
    expect(r.review).toBe(false);
  });

  it('sends a guess to a human', () => {
    expect(choose(ask('my boss')).review).toBe(true);
  });

  it('honours the follow-up requests', () => {
    const q = ask('My sister loves hiking and coffee', { budget: 150 });
    const first = choose(q).pick.gift.id;
    expect(choose(q, { exclude: [first] }).pick.gift.id).not.toBe(first);
    expect(choose(q, { experience: true }).pick.gift.kind).toBe('experience');
  });

  it('gives every runner-up a reason', () => {
    const r = choose(ask('friend who loves cooking and music', { budget: 150 }));
    for (const o of r.others) expect(whyNot(o, r.pick, usd)).toMatch(/\.$/);
    expect(note(r, 'Birthday', 'Sam')).toMatch(/^Happy birthday, Sam\./);
  });
});

describe('split', () => {
  it('adds up to the cent', () => {
    for (const [total, n] of [[38.85, 4], [100, 3], [0.05, 7]]) {
      expect(split(total, n)).toHaveLength(n);
      expect(split(total, n).reduce((a, b) => a + b, 0)).toBeCloseTo(total, 6);
    }
  });
});

describe('the page', () => {
  it('answers a sample, then explains when it cannot', async () => {
    const user = userEvent.setup();
    render(<Gifting />);
    expect(screen.getByText('The pick')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'A boss I barely know' }));
    expect(screen.getByText('Needs a human')).toBeInTheDocument();
    const budget = screen.getByLabelText(/budget/i);
    await user.clear(budget);
    await user.type(budget, '3');
    await user.click(screen.getByRole('button', { name: 'Find the gift' }));
    expect(screen.getByText(/nothing fits \$3\.00/i)).toBeInTheDocument();
  });

  it('links to the same Giftr as the Work section', () => {
    render(<Gifting />);
    expect(screen.getByRole('link', { name: 'Giftr' })).toHaveAttribute('href', PROJECTS.find((p) => p.id === 'giftr').link);
  });
});

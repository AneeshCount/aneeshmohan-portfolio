import { describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  DEFAULT_BUDGETS, SUGGESTED, analyze, answer, categorize, parseEntries, sampleMonth,
} from '../labs/budgeter/engine.js';
import Budgeter from '../labs/budgeter/main.jsx';

/* The lab's promise is that every answer can be checked against the numbers
   on the page, so the numbers are what these tests pin. */

const usd = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);

describe('parseEntries', () => {
  it('splits several purchases from one line', () => {
    const { added } = parseEntries('coffee 4.50, uber home 18');
    expect(added.map((t) => [t.description, t.amount, t.category])).toEqual([
      ['Coffee', 4.5, 'dining'], ['Uber home', 18, 'transport'],
    ]);
  });

  it('tells a thousands separator from a decimal comma', () => {
    expect(parseEntries('rent 1,200').added[0].amount).toBe(1200);
    expect(parseEntries('rent 1,200, coffee 4,50').added.map((t) => t.amount)).toEqual([1200, 4.5]);
    expect(parseEntries('laptop €1,299.99').added[0].amount).toBe(1299.99);
  });

  it('reports lines without an amount instead of guessing', () => {
    const { added, skipped } = parseEntries('lunch with Sam; taxi 9');
    expect(added).toHaveLength(1);
    expect(skipped).toEqual(['lunch with Sam']);
  });
});

describe('categorize', () => {
  it.each([
    ['Uber Eats', 'dining'], ['Uber to airport', 'transport'], ['Gas bill', 'utilities'],
    ['Amazon Prime', 'subscriptions'], ['Amazon headphones', 'shopping'], ['Trader Joe\'s', 'groceries'],
    ['Birthday balloons', 'other'],
  ])('%s is %s', (text, id) => expect(categorize(text)).toBe(id));
});

describe('analyze', () => {
  const a = analyze(sampleMonth(), DEFAULT_BUDGETS);
  const get = (id) => a.categories.find((c) => c.id === id);

  it('adds up', () => {
    expect(a.spent).toBeCloseTo(sampleMonth().reduce((s, t) => s + t.amount, 0), 2);
  });

  it('does not project once-a-month spend forward', () => {
    expect(get('housing').projected).toBe(1400);
    expect(get('dining').projected).toBeGreaterThan(get('dining').spent);
  });

  it('opens on a month with something to say: one category over, others on pace', () => {
    expect(get('dining').status).toBe('over');
    expect(a.flags.some((f) => f.status === 'pace')).toBe(true);
    expect(a.flags[0].status).toBe('over');
  });
});

describe('answer', () => {
  const a = analyze(sampleMonth(), DEFAULT_BUDGETS);

  it.each(SUGGESTED)('answers the suggested question "%s" from the data', (q) => {
    const { lines, used } = answer(q, a, usd);
    expect(lines.length).toBeGreaterThan(0);
    expect(lines.join(' ')).toMatch(/\$\d/);
    expect(used.length).toBeGreaterThan(0);
    expect(lines.join(' ')).not.toMatch(/[\u2012-\u2015\u2212]|undefined|NaN/);
  });

  it('says why, with the gap and the driver', () => {
    const { lines } = answer('why am I over?', a, usd);
    const dining = a.categories.find((c) => c.id === 'dining');
    expect(lines[0]).toContain(usd(dining.spent - dining.budget));
    expect(lines[0]).toMatch(/\d+ purchases, led by /);
  });

  it('only promises savings on money not yet spent', () => {
    for (const f of a.flags) {
      const c = a.categories.find((x) => x.id === f.id);
      expect(f.easeOff).toBeLessThanOrEqual(c.projected - c.spent);
    }
    expect(answer('where can I save?', a, usd).lines.join(' ')).not.toMatch(/use least/);
  });

  it('answers about a category by name', () => {
    expect(answer('how are groceries going?', a, usd).lines[0]).toMatch(/^Groceries: \$/);
  });

  it('gives a straight yes or no on affordability', () => {
    expect(answer('can I afford 50000?', a, usd).lines[0]).toMatch(/^Not/);
    const roomy = analyze([{ id: 'x', day: 1, description: 'Coffee', amount: 5, category: 'dining' }]);
    expect(answer('can I afford 100?', roomy, usd).lines[0]).toMatch(/^Yes/);
  });

  it('copes with an empty month', () => {
    expect(answer('why', analyze([]), usd).lines[0]).toMatch(/nothing to look at/i);
  });
});

describe('the page', () => {
  it('adds a typed purchase and answers a question about it', async () => {
    const user = userEvent.setup();
    render(<Budgeter />);
    await user.type(screen.getByLabelText('What did you spend?'), 'new bicycle 400');
    await user.click(screen.getByRole('button', { name: 'Add' }));
    expect(screen.getByRole('status')).toHaveTextContent('New bicycle to Other');
    await user.click(screen.getByRole('button', { name: 'Why am I over budget?' }));
    await waitFor(() => expect(screen.getByText(/Other is .* over budget/)).toBeInTheDocument(), { timeout: 3000 });
  });
});

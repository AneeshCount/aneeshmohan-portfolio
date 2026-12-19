import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DEFAULT_OFFER, OUTCOMES, PROOF_IDS, PROSPECTS, STYLES, cleanOffer, converse, negotiate, runCampaign } from '../labs/a2a-sales/engine.js';
import A2ASales from '../labs/a2a-sales/main.jsx';

const money = (n) => `$${n}`;
const byId = (offer) => Object.fromEntries(runCampaign({ ...DEFAULT_OFFER, ...offer }, money).talks.map((t) => [t.prospect.id, t]));

describe('negotiate', () => {
  it('keeps both limits, and closes exactly when they overlap', () => {
    for (const { rate } of Object.values(STYLES)) {
      for (let floor = 500; floor <= 3000; floor += 250) for (const list of [floor, floor + 130, floor + 1500, 20000]) {
        for (let ceiling = 500; ceiling <= 3000; ceiling += 250) for (const target of [ceiling, ceiling - 90, ceiling * 0.6]) {
          const { rounds, price } = negotiate({ list, floor, rate }, { target, ceiling });
          const label = JSON.stringify({ rate, floor, list, ceiling, target });
          for (const r of rounds) expect(r.by === 'seller' ? r.price >= floor : r.price <= ceiling, label).toBe(true);
          expect(price !== null, label).toBe(floor <= ceiling);
          if (price !== null) expect(price >= floor && price <= ceiling, label).toBe(true);
        }
      }
    }
  });

  it('only ever moves towards the other side', () => {
    const { rounds } = negotiate({ list: 2400, floor: 1600, rate: 0.25 }, { target: 1300, ceiling: 1900 });
    const of = (by) => rounds.filter((r) => r.by === by).map((r) => r.price);
    expect(of('seller')).toEqual([...of('seller')].sort((a, b) => b - a));
    expect(of('buyer')).toEqual([...of('buyer')].sort((a, b) => a - b));
  });
});

describe('conversations', () => {
  it('shows every kind of ending with the default offer', () => {
    const t = byId();
    expect(Object.fromEntries(Object.entries(t).map(([id, x]) => [id, x.outcome]))).toEqual({
      alder: 'deal', brightline: 'deal', cobalt: 'fit', dune: 'price', elm: 'closed', fathom: 'question',
    });
  });

  it('says it is an AI first, and stops at a no', () => {
    for (const p of PROSPECTS) expect(converse(DEFAULT_OFFER, p, money).log[0].text).toMatch(/I am an AI/);
    const { log } = byId().elm;
    expect(log).toHaveLength(3);
    expect(log.at(-1).act).toBe('close');
  });

  it('never claims what is not ticked', () => {
    for (const id of PROOF_IDS) {
      const proofs = PROOF_IDS.filter((x) => x !== id);
      for (const t of Object.values(byId({ proofs }))) {
        if (t.prospect.need === id && !t.prospect.closed) expect(t.outcome).toBe('fit');
        expect(JSON.stringify(t.log)).not.toContain(`"${id}":true`);
      }
    }
  });

  it('never leaks a private limit it did not offer', () => {
    const { log, rounds } = byId({ floor: 1234 }).alder;
    expect(rounds.some((r) => r.price === 1234)).toBe(false);
    expect(JSON.stringify(log)).not.toContain('1234');
  });

  it('is honest about a late start', () => {
    expect(byId({ weeks: 7 }).brightline.outcome).toBe('time');
  });

  it('hands every agreed price to a human', () => {
    for (const t of Object.values(byId())) if (t.price !== null) {
      expect(OUTCOMES[t.outcome].human).toBe(true);
      expect(t.log.at(-1).act).toBe('escalate');
    }
  });
});

describe('the script', () => {
  it('takes turns and does not repeat itself', () => {
    for (const t of Object.values(byId())) {
      const prices = t.rounds.map((x) => x.by);
      prices.forEach((by, i) => i && expect(by).not.toBe(prices[i - 1]));
      const lines = t.log.filter((m) => !m.data?.final).map((m) => m.text);
      expect(new Set(lines).size).toBe(lines.length);
    }
  });
});

describe('cleanOffer', () => {
  it('repairs nonsense', () => {
    expect(cleanOffer({ ...DEFAULT_OFFER, list: '1000', floor: '5000', weeks: '' })).toMatchObject({ list: 1000, floor: 1000, weeks: 1 });
  });
});

describe('the page', () => {
  it('approves a deal, opens a conversation and reruns with a new mandate', async () => {
    const user = userEvent.setup();
    render(<A2ASales />);
    await user.click(screen.getByRole('button', { name: 'Approve: Alder Clinics' }));
    expect(screen.getByRole('status')).toHaveTextContent(/both signatures/);
    await user.click(screen.getByRole('button', { name: /^Elm Legal/ }));
    expect(screen.getByText(/will not be back/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Company single sign-on' }));
    await user.click(screen.getByRole('button', { name: 'Send the agent out' }));
    expect(screen.getByRole('button', { name: 'Approve: Cobalt Freight' })).toBeInTheDocument();
    expect(within(screen.getByRole('button', { name: /^Cobalt Freight/ })).getByText('Ready to sign')).toBeInTheDocument();
  });
});

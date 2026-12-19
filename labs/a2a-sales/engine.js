/* ════════════════════════════════════════════════════════════════════════
   AI-TO-AI SALES · engine

   One selling agent, several buying assistants, each with a private
   mandate. A conversation is: ask permission, pitch, qualify, negotiate,
   then hand over to people. Pure functions, so every run can be replayed.

   Rules neither side can break:
     - the seller's agent says it is an AI, and stops at the first "no"
     - it only claims what its owner ticked as true
     - no price below the seller's floor or above the buyer's ceiling
     - agents agree terms; only a human signs
   ════════════════════════════════════════════════════════════════════════ */

export const PROOFS = {
  eu: { label: 'Data stays in the EU', ask: 'Does our customer data stay in the EU?', yes: 'Yes. Hosting and processing are in the EU, and the contract says so.', no: 'No, I cannot promise that today.' },
  shop: { label: 'Connects to online shops', ask: 'Can it look up orders in our online shop?', yes: 'Yes. It reads live order status through a standard shop connection.', no: 'No, there is no shop connection yet.' },
  languages: { label: 'Answers in 12 languages', ask: 'Our customers write in many languages. Can it cope?', yes: 'Yes, 12 languages, and it replies in the one the customer used.', no: 'No. It only works in English at the moment.' },
  sso: { label: 'Company single sign-on', ask: 'Do you support single sign-on? Our IT team requires it.', yes: 'Yes, through the usual company sign-in providers.', no: 'No, we do not offer single sign-on yet.' },
};
export const PROOF_IDS = Object.keys(PROOFS);

export const DEFAULT_OFFER = { list: 2400, floor: 1600, weeks: 4, style: 'balanced', proofs: ['eu', 'shop', 'languages'] };

/* How much of the gap the seller gives up each round. */
export const STYLES = { firm: { label: 'Firm', rate: 0.15 }, balanced: { label: 'Balanced', rate: 0.25 }, quick: { label: 'Quick to close', rate: 0.4 } };

/* The companies are invented. `target` and `ceiling` are private to them. */
export const PROSPECTS = [
  { id: 'alder', name: 'Alder Clinics', kind: 'Private clinics', pain: 'front desks answering the same booking questions all day', need: 'eu', weeks: 8, target: 1700, ceiling: 2300 },
  { id: 'brightline', name: 'Brightline Home', kind: 'Online homeware shop', pain: '"where is my order" making up half of all tickets', need: 'shop', weeks: 6, target: 1300, ceiling: 1900 },
  { id: 'cobalt', name: 'Cobalt Freight', kind: 'Logistics', pain: 'dispatchers losing hours to status calls', need: 'sso', weeks: 10, target: 2000, ceiling: 3200 },
  { id: 'dune', name: 'Dune Hotels', kind: 'Small hotel group', pain: 'guests writing at night in languages nobody on shift speaks', need: 'languages', weeks: 5, target: 900, ceiling: 1300 },
  { id: 'elm', name: 'Elm Legal', kind: 'Law firm', pain: 'intake calls piling up', need: 'eu', weeks: 12, target: 2000, ceiling: 3000, closed: true },
  { id: 'fathom', name: 'Fathom Energy', kind: 'Energy supplier', pain: 'billing questions peaking every January', need: 'eu', weeks: 9, target: 1900, ceiling: 2700, clause: 'unlimited liability for data loss' },
];

export const OUTCOMES = {
  deal: { label: 'Ready to sign', human: true },
  question: { label: 'Needs your decision', human: true },
  price: { label: 'Too far apart', human: false },
  fit: { label: 'Not a fit', human: false },
  time: { label: 'Too late for them', human: false },
  closed: { label: 'Asked not to be contacted', human: false },
};

const tens = (n) => Math.round(n / 10) * 10;
const CLOSE_ENOUGH = 60;
const MAX_ROUNDS = 40;
const BUYER_RATE = 0.25;

/* Alternating offers. Each side gives up a share of the remaining gap but
   never crosses its own limit, and the seller gives a little faster the
   longer it takes, so a firm agent does not talk a good deal to death. Converges whenever the limits overlap, and
   stops as soon as neither side can move. */
export function negotiate({ list, floor, rate }, { target, ceiling }) {
  let ask = Math.max(list, floor);
  let bid = Math.min(target, ceiling, ask);
  const rounds = [{ by: 'seller', price: ask }];
  if (ask <= bid) return { rounds, price: ask };
  rounds.push({ by: 'buyer', price: bid });
  for (let i = 0; i < MAX_ROUNDS; i += 1) {
    if (ask - bid <= CLOSE_ENOUGH) {
      /* Meet in the middle, inside both mandates. */
      const price = Math.min(ceiling, Math.max(floor, tens((ask + bid) / 2)));
      return price >= floor ? { rounds, price } : { rounds, price: null };
    }
    const nextAsk = Math.max(floor, Math.min(ask, tens(ask - Math.max(10, (ask - bid) * Math.min(1, rate * (1 + i * 0.2))))));
    const nextBid = Math.min(ceiling, Math.max(bid, tens(bid + Math.max(10, (nextAsk - bid) * BUYER_RATE))));
    if (nextAsk === ask && nextBid === bid) break;
    /* Turns always alternate: a side that cannot move says it is holding. */
    rounds.push({ by: 'seller', price: nextAsk, hold: nextAsk === ask });
    if (nextAsk - nextBid > CLOSE_ENOUGH || nextBid !== bid) rounds.push({ by: 'buyer', price: nextBid, hold: nextBid === bid });
    ask = nextAsk;
    bid = nextBid;
  }
  return { rounds, price: null };
}

/* Enough lines that a normal negotiation never repeats one, and none that
   bluffs: an agent may keep its limit private, but not lie about it. */
const ASKS = [
  (p) => `I can bring it to ${p} a month, same scope.`,
  (p) => `Thank you, that helps. ${p}.`,
  (p) => `Nothing removed, and ${p} a month.`,
  (p) => `I can meet you part of the way: ${p}.`,
  (p) => `${p}. We are getting closer.`,
  (p) => `One more step from me: ${p}.`,
  (p) => `${p}, with the same start date.`,
];
const BIDS = [
  (p) => `We could go to ${p} for the full scope.`,
  (p) => `Good, you moved, so I will too. ${p}.`,
  (p) => `${p}, if it is live on time.`,
  (p) => `I can justify ${p} to my owner.`,
  (p) => `${p}. I think we can finish this.`,
  (p) => `A little more from our side: ${p}.`,
  (p) => `${p} a month from us.`,
];
const HOLD = {
  seller: (p) => `I have to stay at ${p}.`,
  buyer: (p) => `I cannot go higher than ${p}.`,
};
const owner = (name) => (name.endsWith('s') ? `${name}'` : `${name}'s`);

export function converse(offer, prospect, money) {
  const log = [];
  const seller = (act, text, data) => log.push({ from: 'seller', act, text, data });
  const buyer = (act, text, data) => log.push({ from: 'buyer', act, text, data });
  const end = (outcome, why, extra = {}) => ({ prospect, log, outcome, why, price: null, rounds: [], ...extra });

  seller('hello', `Hello. I am an AI agent selling a customer support assistant. May I have two minutes with ${owner(prospect.name)} assistant?`, { automated: true });
  if (prospect.closed) {
    buyer('decline', 'No, thank you. We do not accept sales contact from agents. Please do not write again.', { contact: 'never' });
    seller('close', 'Understood. I have removed you from the list and will not be back.', { suppressed: true });
    return end('closed', 'They said no, so your agent stopped and took them off the list.');
  }
  buyer('consent', 'Go ahead. I am also an AI, and I can agree terms but not sign them.', { can_sign: false });

  seller('pitch', `I think this is about ${prospect.pain}. Our assistant answers those on its own and passes the hard ones to your team.`, { problem: prospect.pain });
  const proof = PROOFS[prospect.need];
  buyer('qualify', `That is the right problem. One thing decides it: ${proof.ask.charAt(0).toLowerCase()}${proof.ask.slice(1)}`, { must_have: prospect.need });
  if (!offer.proofs.includes(prospect.need)) {
    seller('answer', proof.no, { [prospect.need]: false });
    buyer('decline', 'Then we stop here. Thank you for not pretending.', { reason: 'must_have' });
    return end('fit', `They need "${proof.label}", which you have not ticked. Your agent said so instead of bluffing.`);
  }
  seller('answer', proof.yes, { [prospect.need]: true });
  buyer('qualify', `Good. We need it running within ${prospect.weeks} weeks.`, { weeks_max: prospect.weeks });
  if (offer.weeks > prospect.weeks) {
    seller('answer', `We need ${offer.weeks} weeks. I would rather tell you now.`, { weeks: offer.weeks });
    buyer('decline', 'That is too late for us this time.', { reason: 'timeline' });
    return end('time', `They need it in ${prospect.weeks} weeks and you need ${offer.weeks}.`);
  }

  const { rounds, price } = negotiate({ ...offer, rate: STYLES[offer.style].rate }, prospect);
  const turns = { seller: 0, buyer: 0 };
  rounds.forEach((r, i) => {
    const p = money(r.price);
    const speak = r.by === 'seller' ? seller : buyer;
    const act = r.by === 'seller' ? 'offer' : 'counter';
    if (i === 0) speak(act, `We can do ${offer.weeks} ${offer.weeks === 1 ? 'week' : 'weeks'}. The price is ${p} a month.`, { price: r.price, weeks: offer.weeks });
    else if (i === 1) speak(act, `That is above what we planned. We had ${p} in mind.`, { price: r.price });
    else if (r.hold) speak(act, HOLD[r.by](p), { price: r.price, final: true });
    else {
      const lines = r.by === 'seller' ? ASKS : BIDS;
      speak(act, lines[turns[r.by] % lines.length](p), { price: r.price });
      turns[r.by] += 1;
    }
  });

  if (price === null) {
    buyer('decline', 'We are too far apart, and I do not want to waste your time. Let us stop here.', { reason: 'price' });
    seller('close', 'Agreed. Thank you for being straightforward.', {});
    return end('price', 'Your lowest price is above what they can pay. Nobody was pushed past their limit.', { rounds });
  }
  seller('accept', `Then ${money(price)} a month works for both of us.`, { price });
  if (prospect.clause) {
    buyer('condition', `Agreed on price. Our legal team also needs ${prospect.clause}.`, { clause: prospect.clause });
    seller('escalate', 'I am not allowed to decide that. I am passing it to a person, with everything we agreed so far.', { to: 'human', open: prospect.clause });
    return end('question', `Price is agreed. They want ${prospect.clause}, which is not your agent's call.`, { rounds, price });
  }
  buyer('accept', `Agreed. ${money(price)} a month, live in ${offer.weeks} ${offer.weeks === 1 ? 'week' : 'weeks'}. I will take it to my owner.`, { price, can_sign: false });
  seller('escalate', 'And I will take it to mine. Only they can sign.', { to: 'human' });
  return end('deal', `${money(price)} a month, live in ${offer.weeks} ${offer.weeks === 1 ? 'week' : 'weeks'}.`, { rounds, price });
}

/* Form values as a valid offer: a floor above the list price makes no
   sense, so the list price wins. */
export function cleanOffer(raw) {
  const num = (v, low, high) => Math.min(high, Math.max(low, Math.round(Number(v)) || low));
  const list = num(raw.list, 100, 20000);
  return { ...raw, list, floor: Math.min(list, num(raw.floor, 100, 20000)), weeks: num(raw.weeks, 1, 52) };
}

export function runCampaign(offer, money) {
  const talks = PROSPECTS.map((p) => converse(offer, p, money));
  const count = (f) => talks.filter(f).length;
  return {
    talks,
    funnel: [
      ['Contacted', talks.length],
      ['Agreed to talk', count((t) => t.outcome !== 'closed')],
      ['Right fit', count((t) => !['closed', 'fit', 'time'].includes(t.outcome))],
      ['Price agreed', count((t) => t.price !== null)],
    ],
  };
}

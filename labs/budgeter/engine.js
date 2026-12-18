/* ════════════════════════════════════════════════════════════════════════
   AI BUDGETER · engine

   Everything the lab "knows", as pure functions so it is unit-tested
   (tests/budgeter.test.js) and the UI stays thin:

     parseEntries   plain words -> transactions ("coffee 4.50, uber 18")
     categorize     description -> category, by ordered keyword rules
     analyze        transactions + budgets -> spend, pace, flags
     answer         a question -> a plain-language reply from the numbers

   The production version swaps the keyword rules for an LLM and reads a
   bank feed; the shape of the data and the answers stays the same.
   Editorial rule: no em dashes, en dashes or minus signs in any copy.
   ════════════════════════════════════════════════════════════════════════ */

/* A fixed point in a simulated month, so the pace maths reads the same on
   the 1st of a real month as on the 29th. */
export const DEMO_DAY = 18;
export const MONTH_DAYS = 30;

/* Order matters: the first match wins. "Uber Eats" must reach Dining before
   "uber" reaches Transport, "gas bill" Bills before "gas" Transport, and
   "Amazon Prime" Subscriptions before "amazon" Shopping. `fixed` spend is
   paid once a month, so it is not projected forward like daily spend. */
export const CATEGORIES = [
  { id: 'housing', label: 'Housing', budget: 1400, fixed: true, words: /\b(rent|mortgage|landlord|hoa|council tax)\b/i },
  { id: 'subscriptions', label: 'Subscriptions', budget: 60, fixed: true, words: /\b(netflix|spotify|disney|hulu|prime|youtube premium|icloud|chatgpt|claude|notion|adobe|subscription|patreon|audible)\b/i },
  { id: 'dining', label: 'Dining out', budget: 250, words: /\b(restaurant|lunch|dinner|breakfast|brunch|coffee|cafe|café|starbucks|pizza|burger|sushi|takeout|takeaway|uber ?eats|doordash|deliveroo|swiggy|zomato|bar|drinks|beer|nonna'?s)\b/i },
  { id: 'utilities', label: 'Bills & utilities', budget: 220, fixed: true, words: /\b(electric(ity)?|water bill|gas bill|internet|wifi|broadband|phone bill|mobile plan|utilit(y|ies))\b/i },
  { id: 'transport', label: 'Transport', budget: 180, words: /\b(uber|lyft|taxi|cab|bolt|ola|train|metro|subway|bus|fuel|petrol|gas|parking|toll|tube)\b/i },
  { id: 'groceries', label: 'Groceries', budget: 450, words: /\b(grocer(y|ies)|supermarket|whole foods|trader joe'?s|aldi|lidl|tesco|costco|sainsbury'?s|rewe|carrefour|bigbasket|market)\b/i },
  { id: 'health', label: 'Health & fitness', budget: 120, words: /\b(pharmacy|doctor|dentist|gym|yoga|clinic|medicine|vitamins|physio)\b/i },
  { id: 'shopping', label: 'Shopping', budget: 200, words: /\b(amazon|clothes|shoes|jacket|zara|h&m|uniqlo|ikea|target|walmart|shop|mall|headphones|gadget|gift)\b/i },
  { id: 'fun', label: 'Entertainment', budget: 120, words: /\b(movie|cinema|concert|gig|game|steam|tickets?|bowling|museum|theatre|theater)\b/i },
  { id: 'travel', label: 'Travel', budget: 300, words: /\b(flight|hotel|airbnb|booking\.com|trip|holiday|hostel)\b/i },
  { id: 'other', label: 'Other', budget: 100, words: null },
];

export const CATEGORY = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));
export const DEFAULT_BUDGETS = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.budget]));

export function categorize(description) {
  return CATEGORIES.find((c) => c.words?.test(description))?.id ?? 'other';
}

/* ── Parsing ────────────────────────────────────────────────────────────── */

/* "1,200.50" -> 1200.5. A comma followed by exactly three digits is a
   thousands separator; one followed by one or two digits is a decimal
   comma, as most of Europe writes it ("12,50"). */
function toNumber(raw) {
  if (/,\d{3}(\D|$)/.test(raw)) return Number(raw.replace(/,/g, ''));
  return Number(raw.replace(',', '.'));
}

const AMOUNT = /(\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|\d+(?:[.,]\d{1,2})?)/g;

let seq = 0;
const newId = () => `t${Date.now().toString(36)}${(seq++).toString(36)}`;

/* Splits on new lines, semicolons, and commas that are not part of a
   number, so "rent 1,200, coffee 4,50" is two entries, not four. */
export function parseEntries(text, day = DEMO_DAY) {
  const chunks = String(text)
    .split(/\n|;|,(?!\d)/)
    .map((c) => c.trim())
    .filter(Boolean);

  const added = [];
  const skipped = [];
  for (const chunk of chunks) {
    const amounts = [...chunk.matchAll(AMOUNT)];
    if (!amounts.length) { skipped.push(chunk); continue; }
    const last = amounts[amounts.length - 1];
    const amount = toNumber(last[1]);
    if (!(amount > 0) || amount > 1e7) { skipped.push(chunk); continue; }
    const description = (chunk.slice(0, last.index) + chunk.slice(last.index + last[0].length))
      .replace(/[$€£₹]|\b(usd|eur|gbp|inr|rs|dollars?|euros?|pounds?)\b/gi, '')
      .replace(/\s+/g, ' ')
      .replace(/^(on|for|at)\s+/i, '')
      .trim() || 'Expense';
    added.push({
      id: newId(),
      day,
      description: description.charAt(0).toUpperCase() + description.slice(1),
      amount: Math.round(amount * 100) / 100,
      category: categorize(description),
    });
  }
  return { added, skipped };
}

/* ── Sample month ───────────────────────────────────────────────────────── */

/* A believable month to day 18: dining already over, shopping and
   transport on pace to overshoot, everything else comfortable. */
const SAMPLE = [
  [1, 'Rent', 1400], [1, 'Netflix', 15.99], [1, 'Spotify', 11.99], [2, 'iCloud storage', 2.99],
  [2, "Groceries at Trader Joe's", 82.4], [3, 'Coffee', 4.5], [3, 'ChatGPT Plus', 20],
  [4, 'Gym membership', 45], [4, 'Lunch with team', 34], [5, 'Electric bill', 84],
  [5, 'Uber to airport', 38], [6, 'Whole Foods', 64.1], [6, 'Coffee', 5.2],
  [7, 'Dinner at Nonna\'s', 86], [8, 'Internet', 60], [8, 'Uber Eats', 27.8],
  [9, 'Amazon headphones', 89.99], [9, 'Starbucks', 6.1], [10, 'Costco run', 138.75],
  [10, 'Metro card', 33], [11, 'DoorDash pizza', 31.5], [11, 'Movie tickets', 28],
  [12, 'Phone bill', 35], [12, 'Coffee', 4.8], [13, 'Brunch', 42], [13, 'Fuel', 52],
  [14, 'Zara jacket', 79], [14, 'Pharmacy', 18.4], [15, 'Lidl groceries', 41.2],
  [15, 'Coffee', 5.2], [16, 'Sushi dinner', 64], [16, 'Concert tickets', 65],
  [17, 'Coffee', 4.6], [17, 'Uber Eats', 24.3], [18, 'Lunch', 16.9],
];

export function sampleMonth() {
  return SAMPLE.map(([day, description, amount], i) => ({
    id: `s${i}`, day, description, amount, category: categorize(description),
  }));
}

/* ── Analysis ───────────────────────────────────────────────────────────── */

const round = (n) => Math.round(n * 100) / 100;
const sum = (xs) => Math.round(xs.reduce((a, b) => a + b, 0) * 100) / 100;

/* What drove a category: descriptions grouped by their first meaningful
   word ("Coffee" x6, "Uber" x2), biggest total first. */
export function drivers(txns) {
  const groups = new Map();
  for (const t of txns) {
    const key = t.description.toLowerCase().replace(/^(groceries at|dinner at|lunch at)\s+/, '').split(/\s+/)[0];
    const g = groups.get(key) ?? { label: t.description, count: 0, total: 0 };
    /* One purchase keeps its full name; a repeat is named by what repeats. */
    if (g.count === 1) g.label = key.charAt(0).toUpperCase() + key.slice(1);
    g.count += 1;
    g.total += t.amount;
    groups.set(key, g);
  }
  return [...groups.values()]
    .map((g) => ({ ...g, total: Math.round(g.total * 100) / 100 }))
    .sort((a, b) => b.total - a.total);
}

export function analyze(txns, budgets = DEFAULT_BUDGETS, day = DEMO_DAY, monthDays = MONTH_DAYS) {
  const categories = CATEGORIES.map((c) => {
    const items = txns.filter((t) => t.category === c.id);
    const spent = sum(items.map((t) => t.amount));
    const budget = Number(budgets[c.id] ?? c.budget) || 0;
    const projected = c.fixed ? spent : Math.round((spent / day) * monthDays * 100) / 100;
    let status = 'ok';
    if (budget > 0 && spent > budget) status = 'over';
    else if (budget > 0 && projected > budget * 1.05) status = 'pace';
    else if (budget === 0 && spent > 0) status = 'over';
    return { ...c, items, spent, budget, projected, status, pct: budget ? spent / budget : 0 };
  });

  const spent = sum(categories.map((c) => c.spent));
  const budget = sum(categories.map((c) => c.budget));
  const projected = sum(categories.map((c) => c.projected));
  const biggest = [...txns].sort((a, b) => b.amount - a.amount).slice(0, 3);
  const subs = categories.find((c) => c.id === 'subscriptions');

  /* Flags, most urgent first: already over, then on pace to be. */
  const flags = categories
    .filter((c) => c.status !== 'ok')
    .map((c) => ({
      id: c.id,
      status: c.status,
      label: c.label,
      fixed: Boolean(c.fixed),
      gap: round(c.status === 'over' ? c.spent - c.budget : c.projected - c.budget),
      /* What slowing to half the current pace would keep in the account.
         Money already spent cannot be saved, so this only counts what is
         still ahead. */
      easeOff: round((c.projected - c.spent) / 2),
      count: c.items.length,
      top: drivers(c.items).slice(0, 2),
    }))
    .sort((x, y) => (y.status === 'over') - (x.status === 'over') || y.gap - x.gap);

  return { categories, spent, budget, projected, biggest, subs, flags, day, monthDays, count: txns.length };
}

/* ── Answers ────────────────────────────────────────────────────────────── */

export const SUGGESTED = [
  'Why am I over budget?',
  'Where can I save this month?',
  'Can I afford a 300 weekend trip?',
  'How much goes on subscriptions?',
  'What were my biggest expenses?',
];

/* "13 purchases, led by Dinner at Nonna's ($86.00) and Uber x2 ($52.10)" */
export function explain(flag, money) {
  const names = flag.top.map((d) => `${d.label}${d.count > 1 ? ` x${d.count}` : ''} (${money(d.total)})`);
  if (flag.count === 1) return `One purchase: ${names[0]}.`;
  return `${flag.count} purchases, led by ${names.join(' and ')}.`;
}

function categoryFromQuestion(q) {
  const lower = q.toLowerCase();
  return CATEGORIES.find((c) =>
    (c.id !== 'other' && lower.includes(c.label.toLowerCase())) || new RegExp(`\\b${c.id}\\b`).test(lower) || (c.id !== 'other' && c.words?.test(lower))
  );
}

/* Returns { lines, used }: the reply as short paragraphs, and the facts it
   drew on, which the UI shows as a reasoning trace so the answer is
   checkable rather than oracular. */
export function answer(question, a, money) {
  const q = String(question).trim();
  const lower = q.toLowerCase();
  const daysLeft = a.monthDays - a.day;
  const discretionaryLeft = Math.round((a.budget - a.projected) * 100) / 100;

  if (!a.count) {
    return { lines: ['There is nothing to look at yet. Add a few expenses, or load the sample month, and ask again.'], used: [] };
  }

  /* Affordability: "can I afford 300", "buy a 120 jacket" */
  const amountAsked = lower.match(/(\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,2})?/);
  if (/\b(afford|buy|purchase|can i spend)\b/.test(lower) && amountAsked) {
    const want = toNumber(amountAsked[0]);
    const after = Math.round((discretionaryLeft - want) * 100) / 100;
    const lines = after >= 0
      ? [`Yes. At your current pace you finish the month ${money(discretionaryLeft)} under your total budget, so ${money(want)} still leaves ${money(after)} of room.`]
      : discretionaryLeft > 0
        ? [`Not comfortably. You are on pace to finish only ${money(discretionaryLeft)} under budget, so ${money(want)} would put you ${money(-after)} over.`]
        : [`Not this month. You are already on pace to finish ${money(-discretionaryLeft)} over your total budget before adding ${money(want)}.`];
    const flag = [...a.flags].sort((x, y) => y.easeOff - x.easeOff)[0];
    if (after < 0 && flag?.easeOff > 0) {
      lines.push(`The quickest way to make room is ${flag.label}: halving the pace for the ${daysLeft} days left keeps about ${money(flag.easeOff)}.`);
    }
    return { lines, used: ['Projected month total', 'Total budget', `${daysLeft} days left`] };
  }

  /* Why over */
  if (/\b(why|over|overshoot|blow|exceed|wrong|problem)\b/.test(lower)) {
    if (!a.flags.length) {
      return { lines: [`You are not over anywhere. ${money(a.spent)} spent of ${money(a.budget)}, and on pace for ${money(a.projected)} by the end of the month.`], used: ['All category budgets'] };
    }
    const lines = a.flags.slice(0, 3).map((f) => (f.status === 'over'
      ? `${f.label} is ${money(f.gap)} over budget with ${daysLeft} days to go. ${explain(f, money)}`
      : `${f.label} is still inside budget, but on pace to end ${money(f.gap)} over. ${explain(f, money)}`));
    if (a.flags.length > 3) lines.push(`Also worth watching: ${a.flags.slice(3).map((f) => f.label).join(', ')}.`);
    return { lines, used: a.flags.slice(0, 3).map((f) => `${f.label} transactions`) };
  }

  /* Savings */
  if (/\b(save|saving|cut|reduce|cheaper|trim|less)\b/.test(lower)) {
    const ideas = a.flags
      .filter((f) => f.easeOff > 0)
      .sort((x, y) => y.easeOff - x.easeOff)
      .slice(0, 2)
      .map((f) => `${f.label}: halving the pace for the ${daysLeft} days left keeps about ${money(f.easeOff)}. ${explain(f, money)}`);
    if (a.subs?.items.length >= 3) {
      const top = [...a.subs.items].sort((x, y) => y.amount - x.amount)[0];
      ideas.push(`Subscriptions: ${a.subs.items.length} running at ${money(a.subs.spent)} a month. I cannot see which ones you use, but the largest, ${top.description}, is ${money(round(top.amount * 12))} a year.`);
    }
    if (!ideas.length) ideas.push(`Nothing is running hot. You are on pace to finish ${money(discretionaryLeft)} under budget, which is a good month to move that into savings on payday.`);
    return { lines: ideas, used: ['Category pace', 'Repeat merchants', 'Subscriptions'] };
  }

  /* Subscriptions */
  if (/\b(subscription|subscriptions|recurring)\b/.test(lower)) {
    const s = a.subs;
    if (!s?.items.length) return { lines: ['No subscriptions found this month.'], used: ['Subscriptions'] };
    return {
      lines: [
        `${s.items.length} subscriptions, ${money(s.spent)} a month, which is ${money(s.spent * 12)} a year: ${s.items.map((t) => `${t.description} ${money(t.amount)}`).join(', ')}.`,
        s.spent > s.budget ? `That is ${money(s.spent - s.budget)} above the ${money(s.budget)} you set for them.` : `That sits inside the ${money(s.budget)} you set for them.`,
      ],
      used: ['Subscriptions'],
    };
  }

  /* Biggest */
  if (/\b(biggest|largest|most expensive|top|highest)\b/.test(lower)) {
    return {
      lines: [`Your three biggest: ${a.biggest.map((t) => `${t.description} ${money(t.amount)} (day ${t.day})`).join(', ')}.`,
        `Together they are ${Math.round((sum(a.biggest.map((t) => t.amount)) / a.spent) * 100)}% of everything spent so far.`],
      used: ['All transactions'],
    };
  }

  /* A named category */
  const cat = categoryFromQuestion(q);
  if (cat) {
    const c = a.categories.find((x) => x.id === cat.id);
    const d = drivers(c.items).find((x) => x.count > 1);
    return {
      lines: [
        c.items.length
          ? `${c.label}: ${money(c.spent)} across ${c.items.length} ${c.items.length === 1 ? 'purchase' : 'purchases'}, ${Math.round(c.pct * 100)}% of the ${money(c.budget)} budget.`
          : `Nothing in ${c.label} yet this month.`,
        c.items.length && !c.fixed ? `At this pace it ends the month at ${money(c.projected)}.${d ? ` ${d.label} came up ${d.count} times, ${money(d.total)} in total.` : ''}` : '',
      ].filter(Boolean),
      used: [`${c.label} transactions`],
    };
  }

  /* Totals / fallback */
  return {
    lines: [
      `Day ${a.day} of ${a.monthDays}: ${money(a.spent)} spent of ${money(a.budget)}, on pace for ${money(a.projected)}.`,
      a.flags.length
        ? `${a.flags.length === 1 ? 'One category needs' : `${a.flags.length} categories need`} attention: ${a.flags.map((f) => f.label).join(', ')}. Ask me why, or where to save.`
        : 'Every category is on track.',
    ],
    used: ['Month totals'],
  };
}

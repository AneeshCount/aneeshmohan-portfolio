import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../../src/fonts.js';
import '../../src/index.css';
import {
  CATEGORIES, CATEGORY, DEFAULT_BUDGETS, DEMO_DAY, MONTH_DAYS, SUGGESTED,
  analyze, answer, explain, parseEntries, sampleMonth,
} from './engine.js';

/* ════════════════════════════════════════════════════════════════════════
   AI BUDGETER · Studio Lab

   Type spending in plain words; it sorts, budgets, projects the month and
   answers "why" from your own numbers. All of it runs on the device: the
   reasoning is a transparent rule engine (engine.js), and nothing is sent
   anywhere. Production swaps in an LLM and a bank feed.
   ════════════════════════════════════════════════════════════════════════ */

const STORE_KEY = 'lab_budgeter_v1';
const CURRENCIES = { USD: 'en-US', EUR: 'de-DE', GBP: 'en-GB', INR: 'en-IN' };
const EXAMPLES = ['coffee 4.50, uber home 18', 'groceries at Lidl 62.10', 'new running shoes 120'];

const MONO = 'font-mono text-[10px] uppercase tracking-[0.18em]';

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY));
    if (saved?.txns && saved?.budgets) return saved;
  } catch { /* first visit, or private mode */ }
  return { txns: sampleMonth(), budgets: DEFAULT_BUDGETS, currency: 'USD', sample: true };
}

function StatusTag({ status, gap, money }) {
  if (status === 'ok') return <span className={`${MONO} text-muted`}>On track</span>;
  const over = status === 'over';
  return (
    <span className={`${MONO} ${over ? 'text-danger' : 'text-accent'}`}>
      {over ? `Over by ${money(gap)}` : `Pace +${money(gap)}`}
    </span>
  );
}

/* Spent as a solid bar, the projection as a ghost behind it, the budget as
   the right edge. One look says "where am I" and "where am I heading". */
function Bar({ c }) {
  const scale = Math.max(c.budget, c.spent, c.projected, 1);
  const tone = c.status === 'over' ? 'bg-danger' : c.status === 'pace' ? 'bg-accent' : 'bg-gold';
  return (
    <div className="relative mt-2.5 h-1.5 rounded-full bg-hair/10 overflow-hidden" aria-hidden="true">
      {!c.fixed && <div className={`absolute inset-y-0 left-0 rounded-full opacity-25 ${tone}`} style={{ width: `${(c.projected / scale) * 100}%` }} />}
      <div className={`absolute inset-y-0 left-0 rounded-full ${tone} transition-all duration-500`} style={{ width: `${(c.spent / scale) * 100}%` }} />
      {c.budget > 0 && c.budget < scale && (
        <div className="absolute inset-y-0 w-px bg-ivory" style={{ left: `${(c.budget / scale) * 100}%` }} />
      )}
    </div>
  );
}

function Overview({ a, money }) {
  const left = Math.round((a.budget - a.projected) * 100) / 100;
  const pct = Math.min(100, (a.spent / Math.max(a.budget, 1)) * 100);
  return (
    <section className="surface p-6 sm:p-8">
      <div className="flex items-center justify-between gap-4">
        <p className={`${MONO} text-gold`}>This month</p>
        <p className={`${MONO} text-muted`}>Day {a.day} of {a.monthDays}</p>
      </div>
      <div className="mt-5 flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <span className="font-display text-4xl sm:text-5xl text-ivory">{money(a.spent)}</span>
        <span className="text-[15px] text-muted">of {money(a.budget)}</span>
      </div>
      <div className="relative mt-5 h-2 rounded-full bg-hair/10">
        <div className="h-full rounded-full bg-accent transition-all duration-500" style={{ width: `${pct}%` }} />
        {/* Where the calendar is: spending ahead of this line is running hot. */}
        <div className="absolute -top-1 -bottom-1 w-px bg-ivory/70" style={{ left: `${(a.day / a.monthDays) * 100}%` }} title="Today" />
      </div>
      <p className="mt-5 text-[14px] text-muted leading-relaxed">
        On pace for <span className="text-ivory">{money(a.projected)}</span> by the end of the month,{' '}
        {left >= 0
          ? <><span className="text-ivory">{money(left)}</span> under budget.</>
          : <><span className="text-danger">{money(-left)} over</span> budget.</>}
      </p>
    </section>
  );
}

function Budgets({ a, money, budgets, setBudget }) {
  const shown = a.categories.filter((c) => c.spent > 0 || c.status !== 'ok' || budgets[c.id] !== c.budget)
    .sort((x, y) => (y.status === 'over') - (x.status === 'over') || (y.status === 'pace') - (x.status === 'pace') || y.spent - x.spent);
  return (
    <section className="surface p-6 sm:p-8">
      <p className={`${MONO} text-gold`}>Budgets</p>
      <ul className="mt-5 space-y-5">
        {shown.map((c) => (
          <li key={c.id}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-[15px] text-ivory">{c.label}</span>
              <span className="text-[13px] text-muted whitespace-nowrap">
                {money(c.spent)} /{' '}
                <label className="inline-flex">
                  <span className="sr-only">{c.label} budget</span>
                  <input
                    type="number" min="0" inputMode="numeric" value={budgets[c.id]}
                    onChange={(e) => setBudget(c.id, e.target.value)}
                    className="w-[4.5rem] bg-transparent border-b border-hair/20 focus:border-accent text-ivory text-right outline-none"
                  />
                </label>
              </span>
            </div>
            <Bar c={c} />
            <div className="mt-2 flex justify-end">
              <StatusTag status={c.status} gap={c.status === 'over' ? c.spent - c.budget : c.projected - c.budget} money={money} />
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-[12px] text-muted">Tap a budget to change it. The faint bar is where the category is heading by month end.</p>
    </section>
  );
}

function AddSpending({ onAdd }) {
  const [text, setText] = useState('');
  const [note, setNote] = useState(null);
  const submit = (e) => {
    e?.preventDefault();
    const { added, skipped } = parseEntries(text);
    if (!added.length) { setNote({ bad: true, text: text.trim() ? 'I could not find an amount in that. Try "coffee 4.50".' : 'Type something like "lunch 12, taxi 9".' }); return; }
    onAdd(added);
    const sorted = added.map((t) => `${t.description} to ${CATEGORY[t.category].label}`).join(', ');
    setNote({ text: `Added ${added.length}: ${sorted}.${skipped.length ? ` Skipped ${skipped.length} without an amount.` : ''}` });
    setText('');
  };
  return (
    <section className="surface p-6 sm:p-8">
      <p className={`${MONO} text-gold`}>Add spending</p>
      <form onSubmit={submit} className="mt-4">
        <label htmlFor="spend" className="sr-only">What did you spend?</label>
        <textarea
          id="spend" rows="2" value={text} onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) submit(e); }}
          placeholder="coffee 4.50, uber to airport 38"
          className="w-full rounded-lg bg-hair/[0.04] border border-hair/10 px-4 py-3 text-[16px] text-ivory placeholder:text-muted/50 focus:outline-none focus:border-accent/50 transition resize-none"
        />
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {EXAMPLES.map((ex) => (
            <button key={ex} type="button" onClick={() => setText(ex)} className="chip tactile !py-2.5 sm:!py-1.5 hover:border-accent/40">{ex}</button>
          ))}
          <button type="submit" className="btn-primary ml-auto">Add</button>
        </div>
      </form>
      {note && <p role="status" className={`mt-4 text-[13px] leading-relaxed ${note.bad ? 'text-danger' : 'text-muted'}`}>{note.text}</p>}
    </section>
  );
}

function Ask({ a, money }) {
  const [q, setQ] = useState('');
  const [log, setLog] = useState([]);
  const [thinking, setThinking] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const ask = (question) => {
    if (!question.trim() || thinking) return;
    setThinking(true);
    setQ('');
    /* The answer is instant; the short beat is there so the visitor sees
       the question land before the reply, the way a real agent reads. */
    timer.current = setTimeout(() => {
      setLog((l) => [{ q: question, ...answer(question, a, money) }, ...l].slice(0, 6));
      setThinking(false);
    }, 650);
  };

  return (
    <section className="surface p-6 sm:p-8">
      <div className="flex items-center justify-between gap-4">
        <p className={`${MONO} text-gold`}>Ask your CFO</p>
        <span className={`${MONO} inline-flex items-center gap-2 text-muted`}>
          <span className={`w-1.5 h-1.5 rounded-full ${thinking ? 'bg-accent animate-pulse' : 'bg-gold'}`} />
          {thinking ? 'Reading your month' : 'Ready'}
        </span>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {SUGGESTED.map((s) => (
          <button key={s} onClick={() => ask(s)} disabled={thinking} className="chip tactile !py-2.5 sm:!py-1.5 hover:border-accent/40 disabled:opacity-50 text-left">{s}</button>
        ))}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); ask(q); }} className="mt-4 flex gap-2">
        <label htmlFor="ask" className="sr-only">Ask a question</label>
        <input
          id="ask" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask anything about your month"
          className="min-w-0 flex-1 rounded-lg bg-hair/[0.04] border border-hair/10 px-4 py-3 text-[16px] text-ivory placeholder:text-muted/50 focus:outline-none focus:border-accent/50 transition"
        />
        <button type="submit" disabled={thinking || !q.trim()} className="btn-ghost shrink-0 disabled:opacity-40">Ask</button>
      </form>
      <div className="mt-6 space-y-6" aria-live="polite">
        {log.map((entry, i) => (
          <div key={`${entry.q}-${log.length - i}`} style={i === 0 ? { animation: 'fadeUp .45s both' } : undefined} className={i ? 'opacity-70' : ''}>
            <p className="text-[13px] text-muted">{entry.q}</p>
            <div className="mt-2 border-l-2 border-accent/50 pl-4 space-y-2">
              {entry.lines.map((l) => <p key={l} className="text-[15px] text-ivory leading-relaxed">{l}</p>)}
              {entry.used.length > 0 && (
                <p className={`${MONO} pt-1 text-muted normal-case tracking-normal`}>Based on: {entry.used.join(' · ')}</p>
              )}
            </div>
          </div>
        ))}
        {!log.length && <p className="text-[14px] text-muted">Pick a question above, or type your own. Answers come only from the numbers on this page.</p>}
      </div>
    </section>
  );
}

function Flags({ a, money }) {
  return (
    <section className="surface p-6 sm:p-8">
      <p className={`${MONO} text-gold`}>Flags</p>
      <ul className="mt-4 space-y-4">
        {a.flags.map((f) => (
          <li key={f.id} className="flex gap-3">
            <span className={`mt-[0.55em] w-1.5 h-1.5 shrink-0 rounded-full ${f.status === 'over' ? 'bg-danger' : 'bg-accent'}`} />
            <p className="text-[14px] text-muted leading-relaxed">
              <span className="text-ivory">{f.label}</span>{' '}
              {f.status === 'over' ? <>is over by <span className="text-danger">{money(f.gap)}</span>.</> : <>is on pace to end <span className="text-accent">{money(f.gap)}</span> over.</>}
              {' '}{explain(f, money)}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Ledger({ txns, money, onMove, onRemove }) {
  const [all, setAll] = useState(false);
  const rows = [...txns].reverse().sort((x, y) => y.day - x.day);
  const visible = all ? rows : rows.slice(0, 8);
  return (
    <section className="surface p-6 sm:p-8">
      <p className={`${MONO} text-gold`}>Transactions</p>
      <ul className="mt-4 divide-y divide-hair/8">
        {visible.map((t) => (
          <li key={t.id} className="py-3 flex items-center gap-3">
            <span className="font-mono text-[11px] text-muted w-12 shrink-0">Day {t.day}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[14px] text-ivory">{t.description}</p>
              <label className="inline-flex">
                <span className="sr-only">Category for {t.description}</span>
                <select
                  value={t.category} onChange={(e) => onMove(t.id, e.target.value)}
                  className="bg-transparent text-[12px] text-muted hover:text-ivory outline-none cursor-pointer -ml-1"
                >
                  {CATEGORIES.map((c) => <option key={c.id} value={c.id} className="bg-panel">{c.label}</option>)}
                </select>
              </label>
            </div>
            <span className="text-[14px] text-ivory tabular-nums">{money(t.amount)}</span>
            <button onClick={() => onRemove(t.id)} aria-label={`Remove ${t.description}`} className="tap w-6 h-6 grid place-items-center text-muted hover:text-danger transition">×</button>
          </li>
        ))}
      </ul>
      {!txns.length && <p className="mt-4 text-[14px] text-muted">No transactions yet.</p>}
      {rows.length > 8 && (
        <button onClick={() => setAll((v) => !v)} className={`tap mt-4 ${MONO} text-gold hover:text-accent transition`}>
          {all ? 'Show fewer' : `Show all ${rows.length}`}
        </button>
      )}
    </section>
  );
}

export default function Budgeter() {
  const [state, setState] = useState(load);
  const { txns, budgets, currency } = state;

  useEffect(() => {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch { /* private mode */ }
  }, [state]);

  const money = useMemo(() => {
    const fmt = (digits) => new Intl.NumberFormat(CURRENCIES[currency], { style: 'currency', currency, minimumFractionDigits: digits, maximumFractionDigits: digits });
    const whole = fmt(0);
    const cents = fmt(2);
    return (n) => (Number.isInteger(n) ? whole : cents).format(n);
  }, [currency]);

  const a = useMemo(() => analyze(txns, budgets), [txns, budgets]);
  const patch = (p) => setState((s) => ({ ...s, ...p, sample: false }));

  return (
    <div className="min-h-screen">
      <header className="border-b border-hair/8">
        <div className="shell h-16 flex items-center justify-between gap-4">
          <a href="/#labs" className="inline-flex items-baseline gap-3">
            <span className="font-display text-ivory text-lg tracking-tight">AI Budgeter</span>
            <span className={`${MONO} text-muted hidden sm:inline`}>a-niche Studio Lab</span>
          </a>
          <label className="inline-flex items-center gap-2">
            <span className="sr-only">Currency</span>
            <select value={currency} onChange={(e) => setState((s) => ({ ...s, currency: e.target.value }))}
              className="rounded-full bg-transparent border border-hair/15 px-3 py-1.5 font-mono text-[11px] text-ivory outline-none">
              {Object.keys(CURRENCIES).map((c) => <option key={c} value={c} className="bg-panel">{c}</option>)}
            </select>
          </label>
        </div>
      </header>

      <main className="shell py-12 sm:py-16">
        <div className="max-w-2xl">
          <p className="eyebrow">Live lab</p>
          <h1 className="display-2 mt-5">Your personal CFO.</h1>
          <p className="lede text-muted mt-5">
            Type what you spent in plain words. It sorts it, watches your budgets, flags the overshoot and tells you why.
          </p>
          <p className={`${MONO} text-muted mt-5`}>
            Simulated month, day {DEMO_DAY} of {MONTH_DAYS} · stays in your browser
          </p>
        </div>

        {/* Two columns on a wide screen. On a phone the column wrappers
            dissolve (`contents`) and the panels take one reading order: the
            month, then the CFO to ask about it, then everything else. */}
        <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,.95fr)] lg:items-start">
          <div className="contents lg:grid lg:grid-cols-[minmax(0,1fr)] lg:gap-6">
            <div className="order-2"><Ask a={a} money={money} /></div>
            <div className="order-3"><AddSpending onAdd={(added) => patch({ txns: [...txns, ...added] })} /></div>
            {a.flags.length > 0 && <div className="order-4"><Flags a={a} money={money} /></div>}
            <div className="order-6">
              <Ledger
                txns={txns} money={money}
                onMove={(id, category) => patch({ txns: txns.map((t) => (t.id === id ? { ...t, category } : t)) })}
                onRemove={(id) => patch({ txns: txns.filter((t) => t.id !== id) })}
              />
            </div>
          </div>
          <div className="contents lg:grid lg:grid-cols-[minmax(0,1fr)] lg:gap-6">
            <div className="order-1"><Overview a={a} money={money} /></div>
            <div className="order-5">
              <Budgets a={a} money={money} budgets={budgets} setBudget={(id, v) => patch({ budgets: { ...budgets, [id]: Math.max(0, Number(v) || 0) } })} />
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center gap-4">
          <button onClick={() => setState((s) => ({ ...s, txns: sampleMonth(), budgets: DEFAULT_BUDGETS, sample: true }))} className="btn-ghost">Load the sample month</button>
          <button onClick={() => patch({ txns: [] })} className={`tap ${MONO} text-muted hover:text-ivory transition`}>Start empty</button>
        </div>

        <aside className="mt-12 max-w-2xl border-t border-hair/8 pt-8">
          <p className="text-[14px] text-muted leading-relaxed">
            <span className="text-ivory">How this lab works.</span> The sorting and reasoning here are transparent rules running on your device, so you can check every answer against the numbers. The production version swaps in a language model for messy descriptions and open questions, connects bank feeds through open banking, and sends the overshoot alert to WhatsApp before the month is lost.
          </p>
          <a href="/#contact" className="btn-primary mt-6">Build this for your product</a>
        </aside>
      </main>
    </div>
  );
}

const el = typeof document !== 'undefined' && document.getElementById('root');
if (el) {
  createRoot(el).render(<React.StrictMode><Budgeter /></React.StrictMode>);
}

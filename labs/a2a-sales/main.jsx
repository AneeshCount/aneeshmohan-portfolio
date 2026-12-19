import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../../src/fonts.js';
import '../../src/index.css';
import { CHIP, FIELD, LabShell, MONO, Panel } from '../shell.jsx';
import { DEFAULT_OFFER, OUTCOMES, PROOFS, PROOF_IDS, STYLES, cleanOffer, runCampaign } from './engine.js';

/* ════════════════════════════════════════════════════════════════════════
   AI-TO-AI SALES & MARKETING · Studio Lab

   You set the mandate, your agent does the round, and only the decisions
   come back to you.
   ════════════════════════════════════════════════════════════════════════ */

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const money = (n) => usd.format(n);
const ON = '!border-accent !text-accent';
const tone = (outcome) => (outcome === 'deal' ? 'text-accent' : outcome === 'question' ? 'text-gold' : 'text-muted');

function Mandate({ onRun }) {
  const [form, setForm] = useState(DEFAULT_OFFER);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const toggle = (id) => setForm((f) => ({ ...f, proofs: f.proofs.includes(id) ? f.proofs.filter((x) => x !== id) : [...f.proofs, id] }));
  const submit = (e) => {
    e.preventDefault();
    const offer = cleanOffer(form);
    setForm(offer);
    onRun(offer);
  };
  return (
    <Panel title="Your agent's mandate">
      <p className="mt-4 text-[14px] text-muted leading-relaxed">It sells an AI support assistant. You decide the limits; it cannot cross them.</p>
      <form onSubmit={submit} className="mt-5 space-y-5">
        <div className="grid grid-cols-2 gap-4">
          <label className="block">
            <span className="text-[13px] text-muted">Asking price ($/month)</span>
            <input type="number" min="100" inputMode="numeric" value={form.list} onChange={set('list')} className={`${FIELD} mt-2`} />
          </label>
          <label className="block">
            <span className="text-[13px] text-muted">Lowest price (private)</span>
            <input type="number" min="100" inputMode="numeric" value={form.floor} onChange={set('floor')} className={`${FIELD} mt-2`} />
          </label>
        </div>
        <label className="block">
          <span className="text-[13px] text-muted">Weeks until it can go live</span>
          <input type="number" min="1" max="52" inputMode="numeric" value={form.weeks} onChange={set('weeks')} className={`${FIELD} mt-2`} />
        </label>
        <fieldset>
          <legend className="text-[13px] text-muted">What is true about it. Your agent will not claim the rest.</legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {PROOF_IDS.map((id) => (
              <button key={id} type="button" aria-pressed={form.proofs.includes(id)} onClick={() => toggle(id)} className={`${CHIP} ${form.proofs.includes(id) ? ON : ''}`}>{PROOFS[id].label}</button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="text-[13px] text-muted">How it negotiates</legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {Object.entries(STYLES).map(([id, s]) => (
              <button key={id} type="button" aria-pressed={form.style === id} onClick={() => setForm((f) => ({ ...f, style: id }))} className={`${CHIP} ${form.style === id ? ON : ''}`}>{s.label}</button>
            ))}
          </div>
        </fieldset>
        <button type="submit" className="btn-primary">Send the agent out</button>
      </form>
    </Panel>
  );
}

function Inbox({ talks, decisions, decide, onOpen }) {
  const waiting = talks.filter((t) => OUTCOMES[t.outcome].human);
  const open = waiting.filter((t) => !decisions[t.prospect.id]).length;
  return (
    <Panel title="Your inbox" aside={open ? `${open} waiting` : 'All clear'}>
      {!waiting.length && <p className="mt-4 text-[15px] text-ivory leading-relaxed">Nothing needs you. No deal fit inside your limits this round. Try a lower floor, or tick more of what is true.</p>}
      <ul className="mt-5 space-y-5">
        {waiting.map((t) => {
          const { id, name } = t.prospect;
          const done = decisions[id];
          return (
            <li key={id} className="rounded-lg border border-hair/10 p-4 sm:p-5">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="text-[16px] text-ivory">{name}</h3>
                <span className={`${MONO} ${tone(t.outcome)} text-right`}>{OUTCOMES[t.outcome].label}</span>
              </div>
              <p className="mt-2 text-[14px] text-muted leading-relaxed">{t.why}</p>
              {done ? (
                <p role="status" className="mt-3 text-[14px] text-ivory">
                  {done === 'yes'
                    ? (t.outcome === 'deal' ? 'Approved. The contract would now go out for both signatures.' : 'You will talk to them yourself, with the full conversation attached.')
                    : 'Declined. Your agent would tell them politely today.'}
                </p>
              ) : (
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button onClick={() => decide(id, 'yes')} aria-label={`${t.outcome === 'deal' ? 'Approve' : 'Take over'}: ${name}`} className={`${CHIP} ${ON}`}>{t.outcome === 'deal' ? 'Approve' : 'I will take over'}</button>
                  <button onClick={() => decide(id, 'no')} aria-label={`Decline: ${name}`} className={CHIP}>Decline</button>
                </div>
              )}
              <button onClick={() => onOpen(id)} className={`tap mt-4 ${MONO} text-gold hover:text-accent transition`}>Read the conversation</button>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

function Round({ funnel, talks, active, onOpen }) {
  const top = funnel[0][1];
  return (
    <Panel title="The round" aside={`${talks.length} companies`}>
      <dl className="mt-5 space-y-3">
        {funnel.map(([label, n]) => (
          <div key={label}>
            <div className="flex justify-between gap-4 text-[14px]"><dt className="text-muted">{label}</dt><dd className="text-ivory tabular-nums">{n}</dd></div>
            <div className="mt-1.5 h-1.5 rounded-full bg-hair/10 overflow-hidden" aria-hidden="true"><div className="h-full rounded-full bg-gold" style={{ width: `${(n / top) * 100}%` }} /></div>
          </div>
        ))}
      </dl>
      <ul className="mt-6 border-t border-hair/8 divide-y divide-hair/8">
        {talks.map((t) => (
          <li key={t.prospect.id}>
            <button onClick={() => onOpen(t.prospect.id)} aria-pressed={active === t.prospect.id} className="w-full py-3.5 flex items-center justify-between gap-4 text-left group">
              <span className="min-w-0">
                <span className={`block text-[15px] transition group-hover:text-accent ${active === t.prospect.id ? 'text-accent' : 'text-ivory'}`}>{t.prospect.name}</span>
                <span className="block text-[13px] text-muted">{t.prospect.kind}</span>
              </span>
              <span className={`${MONO} ${tone(t.outcome)} text-right`}>{OUTCOMES[t.outcome].label}</span>
            </button>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

/* Where both sides could have landed. Only a demo can show this: in real
   life neither side ever sees the other's limit. */
function Limits({ talk, offer }) {
  const { target, ceiling } = talk.prospect;
  const low = Math.min(offer.floor, target) * 0.9;
  const high = Math.max(offer.list, ceiling) * 1.05;
  const at = (n) => ((n - low) / (high - low)) * 100;
  const bar = (from, to, className) => <div className={`absolute h-1.5 rounded-full ${className}`} style={{ left: `${at(Math.min(from, to))}%`, width: `${Math.abs(at(to) - at(from))}%` }} />;
  return (
    <div className="mt-5 rounded-lg bg-hair/[0.04] p-5">
      <div className="relative h-8" aria-hidden="true">
        <div className="absolute inset-x-0 top-1">{bar(offer.floor, offer.list, 'bg-accent')}</div>
        <div className="absolute inset-x-0 top-5">{bar(target, ceiling, 'bg-gold')}</div>
        {talk.price !== null && <div className="absolute inset-y-0 w-px bg-ivory" style={{ left: `${at(talk.price)}%` }} />}
      </div>
      <p className="mt-3 text-[13px] text-muted leading-relaxed">
        <span className="text-accent">You</span> would accept {money(offer.floor)} to {money(offer.list)}. <span className="text-gold">They</span> hoped for {money(target)} and could pay {money(ceiling)}.{' '}
        {talk.price !== null ? <span className="text-ivory">They met at {money(talk.price)}.</span> : <span className="text-ivory">The ranges never met.</span>}
      </p>
    </div>
  );
}

function Conversation({ talk, offer }) {
  const [raw, setRaw] = useState(false);
  const [limits, setLimits] = useState(false);
  return (
    <Panel title={`Your agent and ${talk.prospect.name}`} aside={`${talk.log.length} messages`}>
      <div className="mt-4 flex flex-wrap gap-2">
        <button onClick={() => setRaw((v) => !v)} aria-pressed={raw} className={`${CHIP} ${raw ? ON : ''}`}>Show what the machines read</button>
        {talk.rounds.length > 0 && <button onClick={() => setLimits((v) => !v)} aria-pressed={limits} className={`${CHIP} ${limits ? ON : ''}`}>Reveal both limits</button>}
      </div>
      {limits && talk.rounds.length > 0 && <Limits talk={talk} offer={offer} />}
      <ol className="mt-6 space-y-3">
        {talk.log.map((m, i) => (
          <li key={i} className={`flex ${m.from === 'seller' ? 'justify-end' : ''}`} style={{ animation: 'fadeUp .4s both', animationDelay: `${Math.min(i * 90, 1200)}ms` }}>
            <div className={`max-w-[88%] min-w-0 rounded-2xl px-4 py-3 ${m.act === 'escalate' ? 'border border-accent/50 bg-accent/10' : m.from === 'seller' ? 'bg-gold/15' : 'bg-hair/[0.06]'}`}>
              <p className={`${MONO} text-muted`}>{m.from === 'seller' ? 'Your agent' : 'Their assistant'} · {m.act}</p>
              <p className="mt-1.5 text-[15px] text-ivory leading-relaxed">{m.text}</p>
              {raw && <pre className="mt-2 whitespace-pre-wrap break-words font-mono text-[11px] text-muted">{JSON.stringify({ act: m.act, ...m.data })}</pre>}
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-6 border-t border-hair/8 pt-5 text-[14px] text-muted leading-relaxed"><span className={tone(talk.outcome)}>{OUTCOMES[talk.outcome].label}.</span> {talk.why}</p>
    </Panel>
  );
}

const start = () => ({ offer: DEFAULT_OFFER, ...runCampaign(DEFAULT_OFFER, money), run: 0 });

export default function A2ASales() {
  const [state, setState] = useState(start);
  const [active, setActive] = useState('alder');
  const [decisions, setDecisions] = useState({});
  const talk = state.talks.find((t) => t.prospect.id === active);

  const run = (offer) => {
    setState((s) => ({ offer, ...runCampaign(offer, money), run: s.run + 1 }));
    setDecisions({});
  };
  const open = (id) => {
    setActive(id);
    document.getElementById('conversation')?.scrollIntoView?.({ block: 'start' });
  };

  return (
    <LabShell
      name="AI-to-AI Sales"
      title="Your agent talks to theirs."
      lede="Set the limits and send it out. It asks permission, qualifies, negotiates with each company's assistant, and only comes back when a person has to decide."
      meta="Invented companies · nothing is sent"
      how="Both sides here are transparent rules running on your device, so you can check every move. In production, language models write the messages and read the replies, but the limits stay in code: a model can never go below your floor, claim something you have not confirmed, contact someone who said no, or sign."
    >
      <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2 lg:items-start">
        <div className="contents lg:grid lg:grid-cols-[minmax(0,1fr)] lg:gap-6">
          <div className="order-1"><Mandate onRun={run} /></div>
          <div className="order-3"><Round funnel={state.funnel} talks={state.talks} active={active} onOpen={open} /></div>
        </div>
        <div className="contents lg:grid lg:grid-cols-[minmax(0,1fr)] lg:gap-6">
          <div className="order-2" aria-live="polite">
            <Inbox talks={state.talks} decisions={decisions} decide={(id, v) => setDecisions((d) => ({ ...d, [id]: v }))} onOpen={open} />
          </div>
          <div id="conversation" className="order-4 scroll-mt-6"><Conversation key={`${active}-${state.run}`} talk={talk} offer={state.offer} /></div>
        </div>
      </div>
    </LabShell>
  );
}

const el = typeof document !== 'undefined' && document.getElementById('root');
if (el) createRoot(el).render(<React.StrictMode><A2ASales /></React.StrictMode>);

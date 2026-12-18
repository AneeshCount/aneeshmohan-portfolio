import React, { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../../src/fonts.js';
import '../../src/index.css';
import { CHIP, FIELD, LabShell, MONO, Panel } from '../shell.jsx';
import { CRITICS, FEE, OCCASIONS, PHRASE, choose, note, split, whyNot } from './engine.js';

/* ════════════════════════════════════════════════════════════════════════
   GIFTINGAI · Studio Lab

   The explained gift choice behind Giftr, made playable: one brief goes in,
   three critics disagree in the open, one gift comes out with its receipts.
   ════════════════════════════════════════════════════════════════════════ */

const SAMPLES = [
  { label: 'Sister who hikes', name: '', brief: 'My sister, 29. Loves hiking and coffee, hates clutter.', occasion: 'Birthday', budget: 80, days: 7 },
  { label: 'Partner, big year', name: '', brief: 'My husband plays guitar and loves cooking. He is sober.', occasion: 'Anniversary', budget: 150, days: 10 },
  { label: 'Tired new parent', name: '', brief: 'My friend is a new mum, always tired, loves to read. No sweets.', occasion: 'Just because', budget: 75, days: 5 },
  { label: 'A boss I barely know', name: '', brief: 'My boss. I do not know much more.', occasion: 'Thank you', budget: 40, days: 3 },
];

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const money = (n) => usd.format(n);
const rise = (i) => ({ animation: 'fadeUp .5s both', animationDelay: `${i * 220}ms` });

function Brief({ onRun }) {
  const [form, setForm] = useState(SAMPLES[0]);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const run = (f) => onRun({ ...f, budget: Math.max(0, Number(f.budget) || 0), days: Math.max(0, Math.floor(Number(f.days)) || 0) });
  return (
    <Panel title="The brief">
      <div className="mt-4 flex flex-wrap gap-2">
        {SAMPLES.map((s) => (
          <button key={s.label} type="button" onClick={() => { setForm(s); run(s); }} className={CHIP}>{s.label}</button>
        ))}
      </div>
      <form className="mt-5 space-y-4" onSubmit={(e) => { e.preventDefault(); run(form); }}>
        <label className="block">
          <span className="text-[13px] text-muted">Who is it for? Likes, dislikes, anything.</span>
          <textarea rows="3" value={form.brief} onChange={set('brief')} className={`${FIELD} mt-2 resize-none`} />
        </label>
        <div className="grid grid-cols-2 gap-4">
          <label className="block">
            <span className="text-[13px] text-muted">Their name (optional)</span>
            <input value={form.name} onChange={set('name')} autoComplete="off" className={`${FIELD} mt-2`} />
          </label>
          <label className="block">
            <span className="text-[13px] text-muted">Occasion</span>
            <select value={form.occasion} onChange={set('occasion')} className={`${FIELD} mt-2`}>
              {OCCASIONS.map((o) => <option key={o} className="bg-panel">{o}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="text-[13px] text-muted">Budget, all in ($)</span>
            <input type="number" min="1" inputMode="decimal" value={form.budget} onChange={set('budget')} className={`${FIELD} mt-2`} />
          </label>
          <label className="block">
            <span className="text-[13px] text-muted">Days until you need it</span>
            <input type="number" min="0" inputMode="numeric" value={form.days} onChange={set('days')} className={`${FIELD} mt-2`} />
          </label>
        </div>
        <button type="submit" disabled={!form.brief.trim()} className="btn-primary disabled:opacity-40">Find the gift</button>
      </form>
    </Panel>
  );
}

/* What it understood and what it threw out, before any opinion. */
function Reading({ r }) {
  const cut = [['over budget', r.rejected.budget], ['too late', r.rejected.late], ['ruled out by the brief', r.rejected.disliked], ['ruled out by you', r.rejected.asked]].filter(([, n]) => n);
  return (
    <Panel title="What it heard" aside={`${r.considered} gifts checked`}>
      <p className="mt-4 text-[15px] text-ivory leading-relaxed">
        {r.read.likes.length ? `They love ${r.read.likes.map((t) => PHRASE[t].replace('your', 'their')).join(', ')}.` : 'No clear interests in that brief.'}
        {r.read.dislikes.length > 0 && ` Not into ${r.read.dislikes.map((t) => PHRASE[t].replace('your', 'their')).join(', ')}.`}
        {r.read.avoid.length > 0 && ` Avoid ${r.read.avoid.join(' and ')}.`}
      </p>
      <p className="mt-2 text-[14px] text-muted">
        {cut.length ? `Removed: ${cut.map(([why, n]) => `${n} ${why}`).join(', ')}.` : 'Nothing had to be removed.'}
      </p>
    </Panel>
  );
}

function Debate({ r }) {
  return (
    <Panel title="The argument" aside={r.pick.gift.name}>
      <ul className="mt-5 space-y-5">
        {CRITICS.map((k, i) => {
          const { score } = r.pick.votes[i];
          return (
            <li key={k.id} style={rise(i + 1)}>
              <div className="flex items-baseline justify-between gap-4">
                <p className="text-[15px] text-ivory">{k.name} <span className="text-[13px] text-muted">· {k.cares}</span></p>
                <span className="font-mono text-[12px] text-ivory tabular-nums">{Math.round(score * 10)}/10</span>
              </div>
              <div className="mt-2 h-1.5 rounded-full bg-hair/10 overflow-hidden" aria-hidden="true">
                <div className={`h-full rounded-full ${score < 0.5 ? 'bg-danger' : 'bg-gold'}`} style={{ width: `${score * 100}%` }} />
              </div>
              <p className="mt-2 text-[14px] text-muted leading-relaxed">{k.say(r.pick, money)}</p>
            </li>
          );
        })}
      </ul>
      {r.others.length > 0 && (
        <div className="mt-7 border-t border-hair/8 pt-6">
          <h3 className={`${MONO} text-muted`}>Why not the others</h3>
          <ul className="mt-4 space-y-3">
            {r.others.map((o) => (
              <li key={o.gift.id} className="text-[14px] text-muted leading-relaxed">
                <span className="text-ivory">{o.gift.name}</span>, {money(o.offer.total)}. {whyNot(o, r.pick, money)}
              </li>
            ))}
          </ul>
        </div>
      )}
    </Panel>
  );
}

function Pick({ r, occasion, name, onTweak }) {
  const [people, setPeople] = useState(1);
  const { gift, offer, saving, compared } = r.pick;
  const shares = split(offer.total, people);
  const even = shares[0] === shares[shares.length - 1];
  return (
    <section className={`surface p-6 sm:p-8 border ${r.review ? 'border-danger/40' : 'border-accent/40'}`} style={rise(0)} aria-live="polite">
      <div className="flex items-center justify-between gap-4">
        <h2 className={`${MONO} ${r.review ? 'text-danger' : 'text-accent'}`}>{r.review ? 'Needs a human' : 'The pick'}</h2>
        <span className={`${MONO} text-muted`}>{Math.round(r.confidence * 100)}% confident</span>
      </div>
      <p className="mt-4 font-display text-3xl sm:text-4xl text-ivory leading-tight">{gift.name}</p>
      {r.review && (
        <p className="mt-4 text-[14px] text-muted leading-relaxed">
          This is a safe guess, not a considered gift. In production it would go to a person for review instead of being bought. Add one thing they love and run it again.
        </p>
      )}
      <dl className="mt-6 space-y-2 text-[14px]">
        {[[`Gift, from ${offer.seller}`, offer.price], ['Shipping', offer.shipping], [`Service fee (${FEE * 100}%)`, offer.fee]].map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 text-muted"><dt>{k}</dt><dd className="tabular-nums">{v ? money(v) : 'Free'}</dd></div>
        ))}
        <div className="flex justify-between gap-4 border-t border-hair/10 pt-2 text-ivory"><dt>Total</dt><dd className="tabular-nums">{money(offer.total)}</dd></div>
      </dl>
      <p className="mt-3 text-[13px] text-muted">
        {offer.days === 0 ? 'Booked instantly.' : `Arrives in ${offer.days} days.`}
        {compared > 1 && saving > 0 && ` ${money(saving)} less than the dearest of ${compared} sellers.`}
      </p>
      <label className="mt-5 flex items-center justify-between gap-4 text-[14px] text-muted">
        Split it between
        <input type="number" min="1" max="20" inputMode="numeric" value={people} onChange={(e) => setPeople(Math.min(20, Math.max(1, Math.floor(Number(e.target.value)) || 1)))}
          className="w-20 bg-transparent border-b border-hair/20 focus:border-accent text-ivory text-right outline-none py-2" />
      </label>
      {people > 1 && (
        <p className="mt-2 text-[13px] text-ivory">
          {even ? `${money(shares[0])} each.` : `${money(shares[0])} for ${shares.filter((s) => s === shares[0]).length}, ${money(shares[people - 1])} for ${shares.filter((s) => s !== shares[0]).length}. It adds up to the cent.`}
        </p>
      )}
      <div className="mt-6 rounded-lg bg-hair/[0.04] p-5">
        <h3 className={`${MONO} text-muted`}>The note inside</h3>
        <p className="mt-3 font-display text-[18px] text-ivory leading-relaxed">{note(r, occasion, name.trim())}</p>
      </div>
      <div className="mt-6 flex flex-wrap gap-2">
        <button onClick={() => onTweak('exclude', gift.id)} className={CHIP}>Not this one</button>
        <button onClick={() => onTweak('warm')} className={CHIP}>Make it more personal</button>
        <button onClick={() => onTweak('experience')} className={CHIP}>Something to do, not own</button>
      </div>
    </section>
  );
}

export default function Gifting() {
  const [query, setQuery] = useState(SAMPLES[0]);
  const [tweaks, setTweaks] = useState({});
  const r = useMemo(() => choose(query, tweaks), [query, tweaks]);
  const run = (q) => { setQuery(q); setTweaks({}); };
  const tweak = (kind, id) => setTweaks((t) => {
    if (kind === 'exclude') return { ...t, exclude: [...(t.exclude ?? []), id] };
    return kind === 'warm' ? { ...t, lean: 'warm' } : { ...t, experience: true };
  });
  const tweaked = Object.keys(tweaks).length > 0;
  const runKey = JSON.stringify([query, tweaks]);

  return (
    <LabShell
      name="GiftingAI"
      title="It argues its way to the right gift."
      lede="Describe a person, an occasion and a budget. Three critics who want different things fight it out, and you see every reason."
      meta="Sample catalogue · nothing is bought or sent"
      how={<>The critics here are transparent rules over a sample catalogue, running on your device, so every score can be checked. This is the choosing step planned for <a href="https://giftr-liart.vercel.app" target="_blank" rel="noreferrer" className="text-gold hover:text-accent">Giftr</a>, our gifting platform: there, a language model reads the brief, sellers are compared live, anything uncertain goes to a person, and the giver never sees the recipient&apos;s address.</>}
    >
      <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2 lg:items-start">
        <div className="contents lg:grid lg:grid-cols-[minmax(0,1fr)] lg:gap-6">
          <div className="order-1"><Brief onRun={run} /></div>
          <div className="order-3"><Reading r={r} /></div>
        </div>
        <div className="contents lg:grid lg:grid-cols-[minmax(0,1fr)] lg:gap-6">
          <div className="order-2">
            {r.pick ? <Pick key={runKey} r={r} occasion={query.occasion} name={query.name} onTweak={tweak} /> : (
              <Panel title="No honest answer">
                <p className="mt-4 text-[15px] text-ivory leading-relaxed">
                  Nothing fits {money(query.budget)} all in, within {query.days} {query.days === 1 ? 'day' : 'days'}, for this person. I would rather say so than stretch your budget. More money, more time or fewer limits will open it up.
                </p>
              </Panel>
            )}
            {tweaked && <button onClick={() => setTweaks({})} className={`tap mt-4 ${MONO} text-gold hover:text-accent transition`}>Undo my changes</button>}
          </div>
          {r.pick && <div className="order-4"><Debate key={runKey} r={r} /></div>}
        </div>
      </div>
    </LabShell>
  );
}

const el = typeof document !== 'undefined' && document.getElementById('root');
if (el) createRoot(el).render(<React.StrictMode><Gifting /></React.StrictMode>);

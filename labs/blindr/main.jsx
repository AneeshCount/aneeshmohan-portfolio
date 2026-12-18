import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../../src/fonts.js';
import '../../src/index.css';
import { CHIP, FIELD, LabShell, MONO, Panel } from '../shell.jsx';
import {
  INTEREST_IDS, RUNGS, SLOTS, TOPICS, climb, friendNote, newChat, planDate, rankMatches, respond, rung, screen,
} from './engine.js';

/* ════════════════════════════════════════════════════════════════════════
   BLINDR · Studio Lab

   A blind date from first sentence to a table in a public place. Nothing is
   stored: close the tab and the conversation is gone, as it should be.
   ════════════════════════════════════════════════════════════════════════ */

const SAMPLE = 'I cook when I am happy and walk when I am not. I ask too many questions and I remember the answers.';
const STARTERS = ['What made you smile this week?', 'I love long walks with no plan. What do you do for quiet?', 'What does a good ordinary day look like for you?'];

function Profile({ onDone }) {
  const [nick, setNick] = useState('');
  const [brief, setBrief] = useState('');
  const [interests, setInterests] = useState([]);
  const [pace, setPace] = useState('slow');
  const [adult, setAdult] = useState(false);
  const words = brief.trim() ? brief.trim().split(/\s+/).length : 0;
  const held = screen(brief) ?? screen(nick);
  const ready = nick.trim() && words >= 8 && interests.length > 0 && adult && !held;
  const toggle = (id) => setInterests((xs) => (xs.includes(id) ? xs.filter((x) => x !== id) : xs.length < 3 ? [...xs, id] : xs));
  return (
    <Panel title="You, in words" className="max-w-2xl">
      <form className="mt-5 space-y-6" onSubmit={(e) => { e.preventDefault(); if (ready) onDone({ nick: nick.trim(), brief, interests, pace }); }}>
        <label className="block">
          <span className="text-[13px] text-muted">A nickname. Real names come later.</span>
          <input value={nick} maxLength={20} onChange={(e) => setNick(e.target.value)} autoComplete="off" className={`${FIELD} mt-2`} />
        </label>
        <div>
          <label className="block">
            <span className="text-[13px] text-muted">Describe yourself without saying what you look like.</span>
            <textarea rows="4" value={brief} onChange={(e) => setBrief(e.target.value)} className={`${FIELD} mt-2 resize-none`} />
          </label>
          <div className="mt-2 flex items-center justify-between gap-4 text-[13px] text-muted">
            <span>{words < 8 ? `${8 - words} more words` : 'Good. That sounds like a person.'}</span>
            <button type="button" onClick={() => { setBrief(SAMPLE); if (!nick) setNick('Wren'); }} className="tap text-gold hover:text-accent transition">Use an example</button>
          </div>
        </div>
        <fieldset>
          <legend className="text-[13px] text-muted">Up to three things you could talk about for an hour</legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {INTEREST_IDS.map((id) => {
              const on = interests.includes(id);
              return <button key={id} type="button" aria-pressed={on} onClick={() => toggle(id)} className={`${CHIP} ${on ? '!border-accent !text-accent' : ''}`}>{TOPICS[id].label}</button>;
            })}
          </div>
        </fieldset>
        <fieldset>
          <legend className="text-[13px] text-muted">Your pace</legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {[['slow', 'Slow and deep'], ['easy', 'Light to begin with']].map(([id, label]) => (
              <button key={id} type="button" aria-pressed={pace === id} onClick={() => setPace(id)} className={`${CHIP} ${pace === id ? '!border-accent !text-accent' : ''}`}>{label}</button>
            ))}
          </div>
        </fieldset>
        <label className="flex items-center gap-3 py-2 text-[14px] text-muted">
          <input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} className="w-5 h-5 accent-current text-accent" />
          I am 18 or older
        </label>
        {held && <p role="alert" className="text-[13px] text-danger">{held.text}</p>}
        <button type="submit" disabled={!ready} className="btn-primary disabled:opacity-40">Meet someone</button>
      </form>
    </Panel>
  );
}

function Match({ matches, onStart }) {
  const [i, setI] = useState(0);
  const { person, reasons } = matches[i];
  return (
    <Panel key={person.id} title={i === 0 ? 'Your strongest match' : 'Another match'} aside={`${i + 1} of ${matches.length}`} className="max-w-2xl">
      <div style={{ animation: 'fadeUp .5s both' }}>
        <p className="mt-5 font-display text-4xl text-ivory">{person.nick}, {person.age}</p>
        <p className={`${MONO} mt-2 text-muted`}>No photo. That is the point.</p>
        <blockquote className="mt-6 border-l-2 border-accent/50 pl-4 text-[17px] text-ivory leading-relaxed">{person.brief}</blockquote>
        <h3 className={`${MONO} mt-7 text-muted`}>Why you two</h3>
        <ul className="mt-3 space-y-2">
          {reasons.map((why) => <li key={why} className="text-[14px] text-muted leading-relaxed">{why}</li>)}
        </ul>
        <div className="mt-7 flex flex-wrap items-center gap-3">
          <button onClick={() => onStart(matches[i])} className="btn-primary">Say hello</button>
          {matches.length > 1 && <button onClick={() => setI((i + 1) % matches.length)} className="btn-ghost">Someone else</button>}
        </div>
      </div>
    </Panel>
  );
}

function Chat({ chat, setChat, onEnd }) {
  const [text, setText] = useState('');
  const [held, setHeld] = useState(null);
  const [pending, setPending] = useState(null);
  const timer = useRef(0);
  const log = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => { if (log.current) log.current.scrollTop = log.current.scrollHeight; }, [chat, pending]);

  const send = (e) => {
    e.preventDefault();
    const message = text.trim();
    if (!message || pending) return;
    /* Once both have said yes to a date, swapping numbers is their call.
       Pressure is never fine. */
    const found = screen(message);
    const problem = found && (chat.level < RUNGS.length || found.kind === 'pressure') ? found : null;
    setHeld(problem);
    if (problem) return; // held: the text stays in the box to be rewritten
    setText('');
    setPending(message);
    timer.current = setTimeout(() => { setChat((c) => respond(c, message)); setPending(null); }, 900);
  };

  const { person } = chat;
  const shown = pending ? [...chat.messages, { from: 'me', text: pending }] : chat.messages;
  return (
    <Panel title={chat.level >= 2 ? `${person.name} (${person.nick})` : person.nick} aside={pending ? 'Typing' : 'Simulated match'}>
      <ol ref={log} aria-live="polite" aria-label="Conversation" className="mt-5 max-h-[26rem] overflow-y-auto space-y-3 pr-1">
        {shown.map((m, i) => (
          <li key={i} className={`flex ${m.from === 'me' ? 'justify-end' : ''}`}>
            <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-[15px] leading-relaxed text-ivory ${m.special ? 'border border-accent/50 bg-accent/10' : m.from === 'me' ? 'bg-gold/15' : 'bg-hair/[0.06]'}`}>
              {m.special && <p className={`${MONO} mb-2 text-accent`}>{m.special}</p>}
              <span className="sr-only">{m.from === 'me' ? 'You: ' : `${person.nick}: `}</span>{m.text}
            </div>
          </li>
        ))}
      </ol>
      {chat.messages.length === 1 && !pending && (
        <div className="mt-5 flex flex-wrap gap-2">
          {STARTERS.map((s) => <button key={s} type="button" onClick={() => setText(s)} className={CHIP}>{s}</button>)}
        </div>
      )}
      <form onSubmit={send} className="mt-5 flex gap-2">
        <label htmlFor="message" className="sr-only">Your message</label>
        <input id="message" value={text} onChange={(e) => { setText(e.target.value); setHeld(null); }} autoComplete="off" placeholder="Write something real" className={`${FIELD} min-w-0 flex-1`} />
        <button type="submit" disabled={!text.trim() || Boolean(pending)} className="btn-ghost shrink-0 disabled:opacity-40">Send</button>
      </form>
      {held && <p role="alert" className="mt-3 text-[13px] leading-relaxed text-danger"><span className="text-ivory">Not sent.</span> {held.text}</p>}
      <button onClick={onEnd} className={`tap mt-5 ${MONO} text-muted hover:text-ivory transition`}>End it kindly</button>
    </Panel>
  );
}

function Ladder({ chat, onClimb }) {
  const next = rung(chat);
  return (
    <Panel title="What opens next" aside="Both must say yes">
      <ol className="mt-5 space-y-5">
        {RUNGS.map((r, i) => {
          const done = i < chat.level;
          const now = i === chat.level;
          return (
            <li key={r.id} className="flex gap-4">
              <span aria-hidden="true" className={`grid place-items-center w-7 h-7 shrink-0 rounded-full border font-mono text-[11px] ${done ? 'bg-accent border-accent text-ink' : now ? 'border-accent text-accent' : 'border-hair/15 text-muted'}`}>{done ? '✓' : i + 1}</span>
              <div className="min-w-0 flex-1">
                <p className={`text-[15px] ${done || now ? 'text-ivory' : 'text-muted'}`}>{r.label}{done && <span className="sr-only"> (open)</span>}</p>
                {now && <p className="mt-1 text-[13px] text-muted leading-relaxed">{next.hint}</p>}
                {now && next.ready && <button onClick={onClimb} className="btn-primary mt-3">I say yes</button>}
              </div>
            </li>
          );
        })}
      </ol>
      <p className="mt-6 border-t border-hair/8 pt-5 text-[13px] text-muted leading-relaxed">
        Photos, numbers and handles are held back until the last step. Questions count for more than message volume.
      </p>
    </Panel>
  );
}

function DatePlan({ chat, shared }) {
  const plans = useMemo(() => planDate(chat, shared), [chat, shared]);
  const [plan, setPlan] = useState(plans[0]);
  const [slot, setSlot] = useState(SLOTS[0]);
  const [pledged, setPledged] = useState(false);
  const { name } = chat.person;
  return (
    <section className="surface border border-accent/40 p-6 sm:p-8" style={{ animation: 'fadeUp .5s both' }}>
      <h2 className={`${MONO} text-accent`}>You both said yes</h2>
      <p className="mt-4 font-display text-3xl text-ivory">Meet {name}. Somewhere public.</p>
      {!pledged ? (
        <>
          <div className="mt-6 space-y-3" role="group" aria-label="Place">
            {plans.map((p) => (
              <button key={p.id} aria-pressed={plan.id === p.id} onClick={() => setPlan(p)}
                className={`tactile block w-full rounded-lg border p-4 text-left transition ${plan.id === p.id ? 'border-accent bg-accent/10' : 'border-hair/10 hover:border-accent/40'}`}>
                <span className="block text-[15px] text-ivory">{p.place}</span>
                <span className="mt-1 block text-[13px] text-muted">{p.why}</span>
              </button>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Time">
            {SLOTS.map((s) => <button key={s} aria-pressed={slot === s} onClick={() => setSlot(s)} className={`${CHIP} ${slot === s ? '!border-accent !text-accent' : ''}`}>{s}</button>)}
          </div>
          <p className="mt-6 text-[14px] text-muted leading-relaxed">The pledge: I will be there, or I will say so a day before. Nobody waits alone at a table.</p>
          <button onClick={() => setPledged(true)} className="btn-primary mt-4">I pledge to show up</button>
        </>
      ) : (
        <div role="status">
          <p className="mt-5 text-[16px] text-ivory leading-relaxed">{plan.place}. {slot}. {name} made the same pledge.</p>
          <div className="mt-5 rounded-lg bg-hair/[0.04] p-5">
            <h3 className={`${MONO} text-muted`}>Send this to a friend first</h3>
            <p className="mt-3 text-[15px] text-ivory leading-relaxed">{friendNote(name, plan, slot)}</p>
          </div>
          <p className="mt-5 text-[13px] text-muted">This is a demo, so no date is booked and {name} is a character.</p>
          <button onClick={() => setPledged(false)} className={`tap mt-4 ${MONO} text-gold hover:text-accent transition`}>Change the plan</button>
        </div>
      )}
    </section>
  );
}

export default function Blindr() {
  const [me, setMe] = useState(null);
  const [match, setMatch] = useState(null);
  const [chat, setChat] = useState(null);
  const [met, setMet] = useState([]);
  const [ended, setEnded] = useState(null);

  const matches = useMemo(() => (me ? rankMatches(me).filter((m) => !met.includes(m.person.id)) : []), [me, met]);
  const start = (m) => { setMatch(m); setChat(newChat(m.person)); setEnded(null); };
  const end = () => { setEnded(chat.person.nick); setMet((ids) => [...ids, chat.person.id]); setChat(null); };
  const restart = () => { setMe(null); setChat(null); setMet([]); setEnded(null); };

  return (
    <LabShell
      name="Blindr"
      title="Fall for the words first."
      lede="Blind dating with no photos. You write, you match on what you said, and a real date only opens when you both say yes."
      meta="Simulated matches · 18+ · nothing is stored or sent"
      how="The people here are characters with written replies, and the matching and safety checks are transparent rules on your device. In a real product the same steps run between two verified adults: identity checks, a language model watching for pressure and scams, reporting and blocking, partner venues, and a show-up record that keeps no-shows out."
    >
      <div className="mt-10">
        {ended && (
          <p role="status" className="mb-6 max-w-2xl text-[15px] text-muted leading-relaxed">
            {ended} received: &quot;Thank you for talking with me. I do not think we are a match, and I wish you well.&quot; No ghosting, and no reason to give.
          </p>
        )}
        {!me && <Profile onDone={setMe} />}
        {me && !chat && matches.length > 0 && <Match matches={matches} onStart={start} />}
        {me && !chat && !matches.length && (
          <Panel title="That is everyone for now" className="max-w-2xl">
            <p className="mt-4 text-[15px] text-ivory">Four conversations is plenty. Come back with new words.</p>
          </Panel>
        )}
        {me && chat && (
          <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,.8fr)] lg:items-start">
            <Chat chat={chat} setChat={setChat} onEnd={end} />
            <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
              {chat.level === RUNGS.length && <DatePlan chat={chat} shared={match.shared} />}
              <Ladder chat={chat} onClimb={() => setChat(climb)} />
            </div>
          </div>
        )}
        {me && <button onClick={restart} className={`tap mt-8 ${MONO} text-muted hover:text-ivory transition`}>Start over</button>}
      </div>
    </LabShell>
  );
}

const el = typeof document !== 'undefined' && document.getElementById('root');
if (el) createRoot(el).render(<React.StrictMode><Blindr /></React.StrictMode>);

import { Suspense, lazy, useEffect, useState } from 'react';
import { isHydrating } from '../hydration.js';
import { useLang } from '../i18n.jsx';
import { useReveal, useTabs } from '../ui.jsx';

/* The two consoles, their scripts and the DE/ES/FR transcript dictionaries
   are the heaviest code on the page and sit well below the fold, so they
   load as their own chunk instead of delaying the first paint. */
const VoiceAgent = lazy(() => import('../voice.jsx').then((m) => ({ default: m.VoiceAgent })));
const AgentConsole = lazy(() => import('../agent.jsx').then((m) => ({ default: m.AgentConsole })));

/* Holds the console's footprint while its chunk arrives, so nothing below
   jumps when it lands. */
function ConsoleSkeleton() {
  return <div className="surface min-h-[34rem] animate-pulse" aria-busy="true" />;
}

/* ?tab=agent deep-links straight to the ops agent; anything else opens on the
   voice call, which is the stronger first impression. */
function initialTab() {
  try {
    return new URLSearchParams(window.location.search).get('tab') === 'agent' ? 1 : 0;
  } catch {
    return 0;
  }
}

export function Playground() {
  const { s } = useLang();
  const ref = useReveal();
  const [tab, setTab] = useState(initialTab);
  /* The prerender cannot wait for a lazy chunk, so the server and the
     hydrating pass both render the skeleton, and the console is requested
     once the page is live. Without this React discards the boundary's HTML
     and logs a recoverable error on every visit. */
  const [live, setLive] = useState(() => !isHydrating());
  useEffect(() => { setLive(true); }, []);
  const labels = [s.pg.tabVoice, s.pg.tabOps];
  /* Shares the a11y contract with the Services strip and the work orbit, so
     all three are one tab stop with arrow keys inside, rather than three
     different keyboard behaviours that happen to look alike. */
  const { tabProps, listProps, panelProps } = useTabs({ count: 2, active: tab, onSelect: setTab });

  return (
    <section id="play" ref={ref} className="border-t border-hair/8">
      <div className="shell section-y">
        <div className="reveal max-w-2xl">
          <div className="eyebrow">{s.pg.eyebrow}</div>
          <h2 className="display-2 mt-5">{s.pg.h2a}<br className="hidden sm:block" /> {s.pg.h2b}</h2>
          <p className="reveal lede text-muted mt-6 max-w-xl">
            {s.pg.p1}<span className="text-ivory">{s.pg.voice}</span>{s.pg.p2}<span className="text-ivory">{s.pg.ops}</span>{s.pg.p3}
          </p>
        </div>

        {/* The two tab labels are full sentences in four languages, so the
            switch scrolls sideways on a phone rather than wrapping each label
            onto two lines inside its own pill. */}
        <div className="reveal mt-10 -mx-5 px-5 sm:mx-0 sm:px-0 overflow-x-auto no-scrollbar">
          <div {...listProps} aria-label={s.pg.eyebrow} className="tabstrip">
            {labels.map((label, i) => (
              <button key={label} {...tabProps(i, 'play-panel')} className="tab tactile">
                {label}
              </button>
            ))}
          </div>
        </div>

        <div {...panelProps('play-panel')} className="reveal mt-7">
          {live ? (
            <Suspense fallback={<ConsoleSkeleton />}>
              {tab === 0 ? <VoiceAgent onOps={() => setTab(1)} /> : <AgentConsole />}
            </Suspense>
          ) : <ConsoleSkeleton />}
        </div>
      </div>
    </section>
  );
}

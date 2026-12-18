/* The frame the labs share: header, title block and the honest footer. */
export const MONO = 'font-mono text-[10px] uppercase tracking-[0.18em]';
export const FIELD = 'w-full rounded-lg bg-hair/[0.04] border border-hair/10 px-4 py-3 text-[16px] text-ivory placeholder:text-muted/50 focus:outline-none focus:border-accent/50 transition';
export const CHIP = 'chip tactile !py-2.5 sm:!py-1.5 hover:border-accent/40 text-left';

export function Panel({ title, aside, children, className = '' }) {
  return (
    <section className={`surface p-6 sm:p-8 ${className}`}>
      <div className="flex items-center justify-between gap-4">
        <h2 className={`${MONO} text-gold`}>{title}</h2>
        {aside && <span className={`${MONO} text-muted text-right`}>{aside}</span>}
      </div>
      {children}
    </section>
  );
}

export function LabShell({ name, title, lede, meta, how, children }) {
  return (
    <div className="min-h-screen">
      <header className="border-b border-hair/8">
        <div className="shell h-16 flex items-center">
          <a href="/#labs" className="inline-flex items-baseline gap-3">
            <span className="font-display text-ivory text-lg tracking-tight">{name}</span>
            <span className={`${MONO} text-muted hidden sm:inline`}>a-niche Studio Lab</span>
          </a>
        </div>
      </header>
      <main className="shell py-12 sm:py-16">
        <div className="max-w-2xl">
          <p className="eyebrow">Live lab</p>
          <h1 className="display-2 mt-5">{title}</h1>
          <p className="lede text-muted mt-5">{lede}</p>
          <p className={`${MONO} text-muted mt-5`}>{meta}</p>
        </div>
        {children}
        <aside className="mt-12 max-w-2xl border-t border-hair/8 pt-8">
          <p className="text-[14px] text-muted leading-relaxed"><span className="text-ivory">How this lab works.</span> {how}</p>
          <a href="/#contact" className="btn-primary mt-6">Build this for your product</a>
        </aside>
      </main>
    </div>
  );
}

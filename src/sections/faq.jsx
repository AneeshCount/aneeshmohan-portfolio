import { useLang } from '../i18n.jsx';
import { useReveal } from '../ui.jsx';
import { SEO } from '../seo.js';

/* ════════════════════════════════════════════════════════════════════════
   FAQ. The questions a buyer asks before the first call, answered in full.

   Native <details>: every answer is in the HTML whether or not it is open,
   so search engines and AI assistants read it (and the FAQPage JSON-LD the
   prerender emits matches visible content, which Google requires). It also
   works with JavaScript off and needs no state.
   ════════════════════════════════════════════════════════════════════════ */
export function Faq() {
  const { lang } = useLang();
  const ref = useReveal();
  const seo = SEO[lang] ?? SEO.EN;

  return (
    <section id="faq" ref={ref} className="border-t border-hair/8">
      <div className="shell section-y grid gap-10 md:grid-cols-[.8fr_1.2fr] md:gap-16">
        <div className="reveal">
          <div className="eyebrow">{seo.faqEyebrow}</div>
          <h2 className="display-2 mt-5">{seo.faqH2}</h2>
        </div>
        <div className="reveal border-t border-hair/10">
          {seo.faq.map((item) => (
            <details key={item.q} className="faq group border-b border-hair/10">
              <summary className="flex cursor-pointer list-none items-start justify-between gap-6 py-5 sm:py-6 text-left">
                <h3 className="card-title">{item.q}</h3>
                <span aria-hidden="true" className="mt-1 shrink-0 font-mono text-lg leading-none text-accent transition-transform duration-300 group-open:rotate-45">+</span>
              </summary>
              <p className="card-body pb-6 pr-8 max-w-2xl">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

import React, { useEffect } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { LangProvider, initialLang } from './i18n.jsx';
import { setHydrating } from './hydration.js';

/* Browser translation (Chrome's built-in Google Translate, Edge, Safari)
   replaces text nodes with <font> wrappers behind React's back. The next
   update, such as switching language or opening a tab, then asks the DOM to
   remove or insert relative to a node that has been moved, which throws
   and blanks the whole page (facebook/react#11538). A visitor landing on
   /de/ with an English browser is exactly who gets the translate prompt.
   These guards turn that crash into a no-op for the moved node: the
   translated text stays, the page keeps working. */
export function guardAgainstTranslation() {
  if (typeof Node !== 'function' || Node.prototype.__translationGuard) return;
  const { removeChild, insertBefore } = Node.prototype;
  Node.prototype.removeChild = function guardedRemove(child) {
    if (child.parentNode !== this) return child;
    return removeChild.call(this, child);
  };
  Node.prototype.insertBefore = function guardedInsert(node, ref) {
    if (ref && ref.parentNode !== this) return node;
    return insertBefore.call(this, node, ref);
  };
  Node.prototype.__translationGuard = true;
}

/* Runs after every effect of the tree it closes (siblings' effects run in
   order), so by then each device-dependent hook has already re-read the real
   device. From here on, newly mounted hooks read it directly. */
function HydrationDone() {
  useEffect(() => { setHydrating(false); }, []);
  return null;
}

/* ════════════════════════════════════════════════════════════════════════
   Mounts a page. When the build prerendered this page in the language the
   visitor is about to see, React adopts the existing HTML (hydration): no
   blank frame, no replayed entrance animation. When it did not (a returning
   visitor who chose German landing on /, or a page that was never
   prerendered, as in the dev server), it renders from scratch as before.
   ════════════════════════════════════════════════════════════════════════ */
/* The one tree both the prerender and the browser render. It must be the
   same shape in both, or position-based ids (useId) come out different and
   hydration fails on the first tab strip. */
export function Root({ page, lang }) {
  return (
    <React.StrictMode>
      <LangProvider initial={lang}>
        {page}
        <HydrationDone />
      </LangProvider>
    </React.StrictMode>
  );
}

export function boot(page) {
  guardAgainstTranslation();
  const el = document.getElementById('root');
  const tree = <Root page={page} />;

  if (el.firstElementChild && el.dataset.lang === initialLang()) {
    setHydrating(true);
    hydrateRoot(el, tree);
  } else {
    el.textContent = '';
    createRoot(el).render(tree);
  }
}

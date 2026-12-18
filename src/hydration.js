/* ════════════════════════════════════════════════════════════════════════
   HYDRATION

   The pages are prerendered at build time (scripts/prerender.mjs), so the
   HTML a crawler or a first paint sees is real content, not an empty root.
   React then hydrates that markup instead of replacing it.

   Hydration requires the first client render to match the server's. Hooks
   whose answer depends on the device (motion tier, media queries) read
   `isHydrating()` and return the server's answer for that first pass, then
   correct themselves in an effect. Anything mounted after hydration gets the
   real value straight away.
   ════════════════════════════════════════════════════════════════════════ */

let hydrating = false;

export const isHydrating = () => hydrating;
export const setHydrating = (v) => { hydrating = v; };

/* What the server assumes about a device it cannot see. */
export const SERVER_TIER = 'full';

/* ════════════════════════════════════════════════════════════════════════
   Self-hosted fonts, one import for every entry.

   Latin subset only: EN/DE/ES/FR all sit inside Basic Latin + Latin-1, so
   the cyrillic, greek, vietnamese and math faces Fontsource ships by default
   were dead weight in the stylesheet (about 60 kB of @font-face rules).

   Weights are the ones the stylesheet can actually resolve to: headings are
   Bodoni 500 (and `.quote` asks for 400 italic, which matches 500 italic),
   body is Inter 400/500 with 600 for two buttons, captions are JetBrains
   400/500. Adding a weight here is cheap; forgetting one makes the browser
   synthesise a fake bold, so grep for font-weight before removing any.
   ════════════════════════════════════════════════════════════════════════ */
import '@fontsource/bodoni-moda/latin-500.css';
import '@fontsource/bodoni-moda/latin-500-italic.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/jetbrains-mono/latin-400.css';
import '@fontsource/jetbrains-mono/latin-500.css';

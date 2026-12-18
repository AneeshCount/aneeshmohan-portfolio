/* ════════════════════════════════════════════════════════════════════════
   SEO, GEO and answer-engine copy, per language.

   Read in two places: the FAQ section on the homepage (visible content) and
   scripts/prerender.mjs (titles, descriptions, hreflang, JSON-LD, llms.txt).
   Search engines only credit FAQPage markup when the same questions are on
   the page, so the section and the structured data come from one source.

   Answers are written to be quoted whole by an AI assistant: the question's
   key noun repeated in the first sentence, a concrete fact, no hype.
   Editorial rule: no em dashes, en dashes or minus signs, any language.
   ════════════════════════════════════════════════════════════════════════ */

export const SITE_NAME = 'a-niche';

export { LANG_PATH, OG_LOCALE, langFromPath } from './config.js';

export const SEO = {
  EN: {
    title: 'a-niche · Voice AI Agents & Agentic AI Development Studio',
    description: 'a-niche is a senior-led AI and software studio. We build voice agents, AI agents and automations, and secure web and mobile products, from idea to production, for clients worldwide.',
    faqEyebrow: 'FAQ',
    faqH2: 'Questions clients ask first.',
    faq: [
      { q: 'What does a-niche build?', a: 'a-niche builds voice AI agents (AI receptionists and outbound callers), AI agents and automations that run real operations, WhatsApp and support assistants, and full-stack web apps, mobile apps, SaaS products and MVPs. Every build is production-grade: secure, integrated with your existing tools, and handed over with full source code.' },
      { q: 'How much does an AI agent or voice agent project cost?', a: 'Every project is quoted at a fixed price per milestone after a short scoping call, so you never pay for promises. If you are not sure where AI fits, start with the fixed-fee AI audit: a two-week deep dive that maps your highest-ROI automations with a costed roadmap, and the fee is credited against your first build.' },
      { q: 'How long does it take to launch?', a: 'A focused voice agent or automation typically goes live in a few weeks, and an MVP or SaaS product ships in weeks rather than months. You see working software in a weekly demo from the first milestone onwards.' },
      { q: 'Which AI models and platforms do you use?', a: 'We choose per project and stay vendor-neutral: Anthropic Claude and OpenAI models, LangGraph and MCP for agents, ElevenLabs, Cartesia, Deepgram, Vapi, Retell, LiveKit and Twilio for voice, and AWS, Google Cloud, Supabase, PostgreSQL and Vercel for infrastructure.' },
      { q: 'Do you work with international clients?', a: 'Yes. a-niche works with clients across the US, EU, Middle East and Asia, async-first, with overlap hours, weekly demo videos and one accountable point of contact. Payment is by direct bank transfer or platform escrow such as Upwork, Malt or Contra.' },
      { q: 'Who owns the code and the IP?', a: 'You do. We sign an NDA before you share anything sensitive, and full source code and IP transfer to you on completion, with documentation, handover training and 30 days of included support.' },
      { q: 'Can a voice agent speak languages other than English?', a: 'Yes. Production voice agents can answer and call in most major languages, and the demos on this site run in English, German, Spanish and French.' },
    ],
  },
  DE: {
    title: 'a-niche · Studio für Voice-AI-Agenten & agentische KI-Entwicklung',
    description: 'a-niche ist ein senior-geführtes Studio für KI und Software. Wir bauen Voice-Agenten, KI-Agenten und Automatisierungen sowie sichere Web- und Mobile-Produkte, von der Idee bis zur Produktion, für Kunden weltweit.',
    faqEyebrow: 'FAQ',
    faqH2: 'Was Kunden zuerst fragen.',
    faq: [
      { q: 'Was baut a-niche?', a: 'a-niche baut Voice-AI-Agenten (KI-Empfang und ausgehende Anrufe), KI-Agenten und Automatisierungen für echte Abläufe, WhatsApp- und Support-Assistenten sowie Full-Stack-Web-Apps, Mobile-Apps, SaaS-Produkte und MVPs. Jedes Projekt ist produktionsreif: sicher, in Ihre Tools integriert und mit vollständigem Quellcode übergeben.' },
      { q: 'Was kostet ein KI-Agent oder Voice-Agent?', a: 'Jedes Projekt wird nach einem kurzen Scoping-Gespräch zum Festpreis pro Meilenstein angeboten, Sie zahlen also nie für Versprechen. Wenn unklar ist, wo KI passt, beginnen Sie mit dem KI-Audit zum Festpreis: zwei Wochen Analyse der Automatisierungen mit dem höchsten ROI samt kalkulierter Roadmap. Die Gebühr wird auf Ihr erstes Projekt angerechnet.' },
      { q: 'Wie lange dauert der Launch?', a: 'Ein fokussierter Voice-Agent oder eine Automatisierung geht meist in wenigen Wochen live, ein MVP oder SaaS-Produkt in Wochen statt Monaten. Ab dem ersten Meilenstein sehen Sie jede Woche lauffähige Software in einer Demo.' },
      { q: 'Welche KI-Modelle und Plattformen nutzen Sie?', a: 'Wir wählen pro Projekt und bleiben herstellerneutral: Modelle von Anthropic Claude und OpenAI, LangGraph und MCP für Agenten, ElevenLabs, Cartesia, Deepgram, Vapi, Retell, LiveKit und Twilio für Voice sowie AWS, Google Cloud, Supabase, PostgreSQL und Vercel als Infrastruktur.' },
      { q: 'Arbeiten Sie mit internationalen Kunden?', a: 'Ja. a-niche arbeitet mit Kunden in den USA, der EU, im Nahen Osten und in Asien, async-first, mit Überschneidungszeiten, wöchentlichen Demo-Videos und einer verantwortlichen Ansprechperson. Bezahlt wird per Banküberweisung oder Plattform-Treuhand wie Upwork, Malt oder Contra.' },
      { q: 'Wem gehören Code und geistiges Eigentum?', a: 'Ihnen. Wir unterzeichnen ein NDA, bevor Sie Sensibles teilen, und übertragen bei Abschluss den vollständigen Quellcode und alle Rechte, mit Dokumentation, Übergabe-Training und 30 Tagen inklusive Support.' },
      { q: 'Kann ein Voice-Agent andere Sprachen als Englisch sprechen?', a: 'Ja. Produktive Voice-Agenten können in den meisten großen Sprachen annehmen und anrufen, und die Demos auf dieser Seite laufen auf Englisch, Deutsch, Spanisch und Französisch.' },
    ],
  },
  ES: {
    title: 'a-niche · Estudio de agentes de voz con IA y desarrollo de IA agéntica',
    description: 'a-niche es un estudio de IA y software dirigido por perfiles senior. Creamos agentes de voz, agentes de IA y automatizaciones, y productos web y móviles seguros, de la idea a producción, para clientes de todo el mundo.',
    faqEyebrow: 'FAQ',
    faqH2: 'Lo primero que preguntan los clientes.',
    faq: [
      { q: '¿Qué construye a-niche?', a: 'a-niche construye agentes de voz con IA (recepcionistas y llamadas salientes), agentes de IA y automatizaciones que operan procesos reales, asistentes de WhatsApp y soporte, y aplicaciones web y móviles full-stack, productos SaaS y MVPs. Todo listo para producción: seguro, integrado con tus herramientas y entregado con el código fuente completo.' },
      { q: '¿Cuánto cuesta un agente de IA o un agente de voz?', a: 'Cada proyecto se presupuesta a precio fijo por hito tras una breve llamada de alcance, así nunca pagas por promesas. Si no tienes claro dónde encaja la IA, empieza con la auditoría de IA a precio fijo: dos semanas para mapear las automatizaciones de mayor ROI con una hoja de ruta costeada, y el importe se descuenta de tu primer proyecto.' },
      { q: '¿Cuánto se tarda en lanzar?', a: 'Un agente de voz o una automatización acotada suele estar en producción en pocas semanas, y un MVP o producto SaaS se lanza en semanas, no meses. Desde el primer hito ves software funcionando en una demo semanal.' },
      { q: '¿Qué modelos y plataformas de IA utilizáis?', a: 'Elegimos según el proyecto y somos neutrales con los proveedores: modelos de Anthropic Claude y OpenAI, LangGraph y MCP para agentes, ElevenLabs, Cartesia, Deepgram, Vapi, Retell, LiveKit y Twilio para voz, y AWS, Google Cloud, Supabase, PostgreSQL y Vercel como infraestructura.' },
      { q: '¿Trabajáis con clientes internacionales?', a: 'Sí. a-niche trabaja con clientes en EE. UU., la UE, Oriente Medio y Asia, en modo asíncrono, con horas de solapamiento, vídeos demo semanales y un único responsable. El pago es por transferencia bancaria o depósito en plataformas como Upwork, Malt o Contra.' },
      { q: '¿De quién son el código y la propiedad intelectual?', a: 'Tuyos. Firmamos un NDA antes de que compartas nada sensible y, al terminar, te transferimos el código fuente completo y la propiedad intelectual, con documentación, formación de traspaso y 30 días de soporte incluido.' },
      { q: '¿Puede un agente de voz hablar otros idiomas además del inglés?', a: 'Sí. Los agentes de voz en producción pueden atender y llamar en la mayoría de los idiomas principales, y las demos de este sitio funcionan en inglés, alemán, español y francés.' },
    ],
  },
  FR: {
    title: 'a-niche · Studio d’agents vocaux IA et de développement d’IA agentique',
    description: 'a-niche est un studio IA et logiciel dirigé par des seniors : agents vocaux, agents IA, automatisations et produits web et mobiles sécurisés, de l’idée à la production, pour des clients du monde entier.',
    faqEyebrow: 'FAQ',
    faqH2: 'Les premières questions de nos clients.',
    faq: [
      { q: 'Que construit a-niche ?', a: 'a-niche construit des agents vocaux IA (standard téléphonique et appels sortants), des agents IA et des automatisations qui pilotent de vraies opérations, des assistants WhatsApp et support, ainsi que des applications web et mobiles full-stack, des produits SaaS et des MVP. Tout est prêt pour la production : sécurisé, intégré à vos outils et livré avec le code source complet.' },
      { q: 'Combien coûte un agent IA ou un agent vocal ?', a: 'Chaque projet est chiffré à prix fixe par jalon après un court appel de cadrage, vous ne payez donc jamais des promesses. Si vous ne savez pas encore où l’IA s’intègre, commencez par l’audit IA à prix fixe : deux semaines pour cartographier les automatisations au meilleur ROI avec une feuille de route chiffrée, et son montant est déduit de votre premier projet.' },
      { q: 'Combien de temps faut-il pour lancer ?', a: 'Un agent vocal ou une automatisation ciblée est généralement en production en quelques semaines, et un MVP ou produit SaaS sort en semaines plutôt qu’en mois. Dès le premier jalon, vous voyez un logiciel fonctionnel lors d’une démo hebdomadaire.' },
      { q: 'Quels modèles et plateformes IA utilisez-vous ?', a: 'Nous choisissons selon le projet, sans dépendance à un fournisseur : modèles Anthropic Claude et OpenAI, LangGraph et MCP pour les agents, ElevenLabs, Cartesia, Deepgram, Vapi, Retell, LiveKit et Twilio pour la voix, et AWS, Google Cloud, Supabase, PostgreSQL et Vercel pour l’infrastructure.' },
      { q: 'Travaillez-vous avec des clients internationaux ?', a: 'Oui. a-niche travaille avec des clients aux États-Unis, dans l’UE, au Moyen-Orient et en Asie, en mode asynchrone, avec des heures de recouvrement, des vidéos de démo hebdomadaires et un interlocuteur unique. Le paiement se fait par virement ou via le séquestre d’une plateforme comme Upwork, Malt ou Contra.' },
      { q: 'À qui appartiennent le code et la propriété intellectuelle ?', a: 'À vous. Nous signons un NDA avant tout partage sensible, puis transférons le code source complet et la propriété intellectuelle à la livraison, avec documentation, formation de passation et 30 jours de support inclus.' },
      { q: 'Un agent vocal peut-il parler d’autres langues que l’anglais ?', a: 'Oui. Les agents vocaux en production peuvent répondre et appeler dans la plupart des grandes langues, et les démos de ce site fonctionnent en anglais, allemand, espagnol et français.' },
    ],
  },
};

/* ════════════════════════════════════════════════════════════════════════
   BLINDR · engine

   Blind dating where words come first. The product idea, as rules:

     rankMatches   who to meet, and why, from words and interests only
     screen        contact details and pressure stop before they are sent
     respond       a simulated match replies (these are characters, and the
                   page says so)
     rung / ask    a ladder of mutual yeses: a small truth, a first name,
                   then a date. Curiosity moves it, not message count
     planDate      a public place, a daytime slot, a way out

   Two things sink blind dates: one side does not feel safe, or one side
   does not show up. Hence the two-sided consent, the locked contact
   details and the show-up pledge.
   ════════════════════════════════════════════════════════════════════════ */

export const TOPICS = {
  food: { label: 'Food', re: /\b(food|cook(s|ing)?|eat(ing)?|restaurants?|dinner|lunch|breakfast|bak(e|ing)|pizza|ramen|coffee|curry)\b/i },
  music: { label: 'Music', re: /\b(music|songs?|band|concerts?|sing(ing)?|guitar|piano|vinyl|albums?|playlist)\b/i },
  nature: { label: 'Nature', re: /\b(nature|hik(e|es|ing)|mountains?|sea|beach|forest|outdoors?|garden(ing)?|walks?|camping)\b/i },
  books: { label: 'Books', re: /\b(books?|read(ing)?|novels?|poetry|writ(e|ing)|stor(y|ies)|library)\b/i },
  travel: { label: 'Travel', re: /\b(travel(ling|ing|s)?|trips?|city|cities|countr(y|ies)|abroad|train|flight)\b/i },
  film: { label: 'Film', re: /\b(films?|movies?|cinema|series|documentar(y|ies)|watch(ing)?)\b/i },
  art: { label: 'Art', re: /\b(art|museums?|paint(ing)?|draw(ing)?|design|pottery|gallery|photograph(y|s)?)\b/i },
  games: { label: 'Games', re: /\b(games?|gaming|chess|puzzles?|board ?games?|quiz)\b/i },
};
export const INTEREST_IDS = Object.keys(TOPICS);

const DEEP = {
  family: /\b(family|mother|mum|mom|father|dad|sister|brother|parents?|grew up|childhood)\b/i,
  work: /\b(work(ing)?|job|career|office|boss|profession)\b/i,
  love: /\b(in love|love life|relationships?|dating|partner|looking for|single|commitment)\b/i,
};

export const topicsIn = (text) => [
  ...Object.entries(TOPICS).filter(([, t]) => t.re.test(text)).map(([id]) => id),
  ...Object.entries(DEEP).filter(([, re]) => re.test(text)).map(([id]) => id),
];

export const PEOPLE = [
  {
    id: 'juniper', nick: 'Juniper', age: 31, name: 'Noor', interests: ['books', 'nature', 'food'], pace: 'slow',
    brief: 'I restore old furniture and talk to it while I work. I would rather have one long conversation than ten quick ones.',
    opener: 'Hello. No photos, so I will start with something true: I reread the same book every winter. What do you go back to?',
    truth: 'I left a safe job at 29 to fix chairs for a living. I was terrified for a year. I still check my savings every Sunday.',
    says: {
      books: 'I fold page corners, which I know is a crime. The marks are how I remember who I was when I read it. What is the last line that stayed with you?',
      nature: 'I walk the same river path every Sunday. You notice more when nothing is new. Are you a same-path person or a new-path person?',
      food: 'I make one very good soup and I have been coasting on it for years. What would you cook for someone you wanted to impress?',
      travel: 'I like arriving somewhere by train, slowly enough that it makes sense. Where did you last feel properly far away?',
      work: 'I repair things people were about to throw out. It makes you patient, and a bit smug about glue. What do you like about what you do?',
      family: 'My grandfather taught me joinery by letting me get it wrong. Who taught you something like that?',
      love: 'I want someone who is kind when it is inconvenient. That is most of the list, honestly. What is on yours?',
      music: 'Only records in the workshop. I like being made to get up and turn it over. What do you put on when nobody is listening?',
    },
    more: ['I like how you put that. What was behind it?', 'That made me put the sandpaper down. Tell me a bit more?', 'I had not thought of it that way. Has it always been like that for you?', 'Mm. I think I understand. What would a good version of that look like?'],
  },
  {
    id: 'marlow', nick: 'Marlow', age: 34, name: 'Teo', interests: ['music', 'food', 'travel'], pace: 'easy',
    brief: 'Night-shift baker. I know what the city sounds like at 4am. Terrible at small talk, good at breakfast.',
    opener: 'Hi. I have been awake since 3 and smell of bread, so you are getting the honest version of me. How was your day, really?',
    truth: 'I was going to be a pianist. I stopped for ten years because I could not stand being only good. I started again in March, badly, and I love it.',
    says: {
      music: 'There is an old piano at the bakery. I play it before the ovens are hot. What song could you hear forever?',
      food: 'Bread is just flour, water and not rushing. I find that comforting. What is the meal that tastes like home to you?',
      travel: 'I choose cities by their breakfast. It has never failed me. Where would you take me for the first meal of the day?',
      work: 'The hours are odd, but I see every sunrise and I am asleep before the bad news. What does your day look like?',
      family: 'Four siblings. I learned to eat fast and argue slowly. Was yours a loud house or a quiet one?',
      love: 'I want to be somebody\'s favourite part of an ordinary Tuesday. What does a good ordinary day look like to you?',
      film: 'I fall asleep in films, but I have a great memory for first halves. Which one should I stay awake for?',
      books: 'I listen to them while I shape loaves. I have ruined two batches over a plot twist. What should be next?',
    },
    more: ['Ha. Go on, I am listening.', 'That is more honest than most people manage at this hour. What happened next?', 'I like that. What made you think of it?', 'Okay, now I am curious. What is the longer version?'],
  },
  {
    id: 'sol', nick: 'Sol', age: 29, name: 'Amara', interests: ['games', 'film', 'art'], pace: 'easy',
    brief: 'I design museum exhibits, so I think about where people stop walking. Competitive about quizzes. Working on it.',
    opener: 'Hey! Quick one, no wrong answers, though I will be judging slightly: what is something ordinary you think is secretly brilliant?',
    truth: 'I am the funny one in every group, and sometimes it is because I do not want to be asked how I am.',
    says: {
      games: 'I once lost a friendship for eleven days over a board game. I was right, though. What do you get competitive about?',
      film: 'I watch the last five minutes twice. Endings are hard, I like to see how they did it. Which ending got you?',
      art: 'I spend my life working out where people will stop and look. What was the last thing that made you stop?',
      travel: 'I go to the smallest museum in every town. There is always one with spoons. What do you look for in a new place?',
      work: 'I get paid to decide how high to hang things. It is the best job. What part of yours would surprise me?',
      family: 'My mum still introduces me as the one who argues. Fair. What would your family say about you?',
      love: 'Someone who laughs, and then asks the second question. What do people usually get wrong about you?',
      food: 'I order for the table and I am never wrong. What is your one correct food opinion?',
    },
    more: ['Okay, that is a good answer and I am annoyed. Why that one?', 'Wait, go back. Say more about that.', 'I was going to make a joke, but that was actually lovely. What else?', 'Noted. I have follow-up questions. First one: since when?'],
  },
  {
    id: 'indigo', nick: 'Indigo', age: 36, name: 'Jonas', interests: ['nature', 'art', 'music'], pace: 'slow',
    brief: 'Physio by day, bad watercolours by night. Recently learned I am allowed to rest. I listen more than I talk.',
    opener: 'Hi there. I am a bit nervous, which I am told is allowed. What has been the best small thing about your week?',
    truth: 'I was with someone for eight years and forgot what I liked. I have spent two years finding out. Turns out it is mostly cold water and quiet.',
    says: {
      nature: 'I swim in the lake until October. The first minute is awful and then everything goes quiet. Where do you go for quiet?',
      art: 'My watercolours are bad and I have framed three. It is good to be a beginner. What are you happily bad at?',
      music: 'Cello, mostly. It sounds like somebody thinking. What do you play when you need to calm down?',
      work: 'People tell you a great deal when you are fixing their shoulder. What do people tend to tell you?',
      family: 'I ring my sister every Wednesday. We mostly say nothing. Who is your person like that?',
      love: 'I am looking for calm, not fireworks. Though I would not refuse the odd firework. What does feeling safe with someone look like to you?',
      books: 'I read slowly, ten pages and then sleep. I have been on one novel since spring. What are you in the middle of?',
      travel: 'One place, for a long time. I like it when the cafe starts recognising me. How do you like to travel?',
    },
    more: ['Thank you for telling me that. How did it feel?', 'I am still thinking about what you said. What matters most in it, for you?', 'That sounds like you. Or what I know of you so far. Is it?', 'I will not rush past that one. Is there more?'],
  },
];

/* ── Matching ───────────────────────────────────────────────────────────── */
const list = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

export function rankMatches({ brief, interests, pace }) {
  const fromWords = topicsIn(brief).filter((t) => TOPICS[t] && !interests.includes(t));
  return PEOPLE.map((p) => {
    const shared = p.interests.filter((i) => interests.includes(i));
    const heard = p.interests.filter((i) => fromWords.includes(i));
    const samePace = p.pace === pace;
    const reasons = [];
    if (shared.length) reasons.push(`You both chose ${list(shared.map((i) => TOPICS[i].label.toLowerCase()))}.`);
    if (heard.length) reasons.push(`You wrote about ${list(heard.map((i) => TOPICS[i].label.toLowerCase()))}, which matters to them too.`);
    if (samePace) reasons.push(pace === 'slow' ? 'You both like to take it slowly.' : 'You both like to keep it light to begin with.');
    if (!reasons.length) reasons.push('Little in common on paper. Sometimes that is the interesting one.');
    return { person: p, shared: [...shared, ...heard], reasons, score: shared.length * 2 + heard.length * 1.5 + (samePace ? 1 : 0) };
  }).sort((a, b) => b.score - a.score);
}

/* ── Safety ─────────────────────────────────────────────────────────────── */
const DIGIT_WORDS = /\b(zero|one|two|three|four|five|six|seven|eight|nine|double|triple)\b/gi;

/* Returns null when the message is fine, or why it was held. A held message
   is never delivered and is never counted against anyone. */
export function screen(text) {
  /* Years are not phone numbers: "I lived there 2019 - 2021" is fine. */
  const bare = text.replace(/\b(19|20)\d\d\b/g, '');
  const digits = (bare.match(/\d/g) ?? []).length;
  const runs = /(\+?\d[\d\s().-]{5,}\d)/.test(bare);
  if ((runs && digits >= 7) || (text.match(DIGIT_WORDS) ?? []).length >= 6) {
    return { kind: 'contact', text: 'That looks like a phone number. Contact details stay locked until you have both said yes to meeting.' };
  }
  if (/[\w.+-]+@[\w-]+\.\w+|https?:\/\/|www\.|(^|\s)@\w{3,}/i.test(text) || /\b(whats ?app|telegram|instagram|insta|snapchat)\b/i.test(text)) {
    return { kind: 'contact', text: 'No handles, links or other apps yet. Moving off the app early is the most common way these things go wrong.' };
  }
  if (/\b(send|show|share)\b.{0,12}\b(me|your?|us)\b.{0,20}\b(pics?|photos?|pictures?|selfies?|nudes?)\b|\bwhat do you look like\b/i.test(text)) {
    return { kind: 'looks', text: 'Looks come last here, for both of you. Ask something a photo could not tell you.' };
  }
  if (/\b(come over|(to|at) (my|your) place|sexy|nudes?|hook ?up)\b/i.test(text)) {
    return { kind: 'pressure', text: 'That would be a lot to receive from a stranger. Slow it down, and first dates here are always in public.' };
  }
  return null;
}

/* ── Conversation ───────────────────────────────────────────────────────── */
export const asksSomething = (text) => /\?/.test(text)
  || /^\s*(what|how|why|where|when|who|which|do you|are you|have you|would you|did you|tell me)\b/i.test(text);

export const newChat = (person) => ({ person, messages: [{ from: 'them', text: person.opener }], used: [], more: 0, level: 0 });

/* Adds the visitor's message and the reply. Pure: returns a new chat. */
export function respond(chat, text) {
  const { person } = chat;
  const topic = topicsIn(text).find((t) => person.says[t] && !chat.used.includes(t));
  let reply;
  let { more, used } = chat;
  if (screen(text)?.kind === 'contact') {
    /* Only reachable once both have said yes to a date. */
    reply = 'Got it, thank you. I will only use it if one of us is running late.';
  } else if (topic) {
    reply = person.says[topic];
    used = [...used, topic];
  } else if (asksSomething(text)) {
    /* Asked something the character has no line for: admit it, and offer
       a thread it can actually talk about. */
    const next = person.interests.find((t) => !used.includes(t));
    reply = next
      ? `I am not sure how to answer that yet. Ask me about ${TOPICS[next].label.toLowerCase()} and you will not get me to stop.`
      : 'Let me save that one for when we meet.';
  } else {
    reply = person.more[more % person.more.length];
    more += 1;
  }
  return { ...chat, used, more, messages: [...chat.messages, { from: 'me', text }, { from: 'them', text: reply }] };
}

/* ── The ladder ─────────────────────────────────────────────────────────── */
export const RUNGS = [
  { id: 'truth', label: 'A small truth', needs: { talk: 3, asks: 1 } },
  { id: 'name', label: 'First names', needs: { talk: 5, asks: 2 } },
  { id: 'date', label: 'A date', needs: { talk: 7, asks: 3 } },
];

export function stats(chat) {
  const mine = chat.messages.filter((m) => m.from === 'me');
  const words = (ms) => ms.reduce((n, m) => n + m.text.trim().split(/\s+/).length, 0);
  const myWords = words(mine);
  const theirWords = words(chat.messages.filter((m) => m.from === 'them' && !m.special));
  return {
    talk: mine.filter((m) => m.text.trim().split(/\s+/).length >= 4).length,
    asks: mine.filter((m) => asksSomething(m.text)).length,
    share: myWords + theirWords ? myWords / (myWords + theirWords) : 0,
  };
}

/* The next rung, and what is still missing before it can be offered. */
export function rung(chat) {
  const next = RUNGS[chat.level];
  if (!next) return null;
  const s = stats(chat);
  const talk = Math.max(0, next.needs.talk - s.talk);
  const asks = Math.max(0, next.needs.asks - s.asks);
  let hint = 'Ready when you are. It only opens if you both say yes.';
  if (talk) hint = `${talk} more real ${talk === 1 ? 'message' : 'messages'} (four words or longer).`;
  else if (asks) hint = `Ask them something. Curiosity opens this one, not more messages (${asks} to go).`;
  return { ...next, ready: !talk && !asks, hint };
}

/* The visitor says yes; the character answers. Only moves when ready. */
export function climb(chat) {
  const r = rung(chat);
  if (!r?.ready) return chat;
  const p = chat.person;
  const line = {
    truth: p.truth,
    name: `Yes. I am ${p.name}. It is nice to finally say it.`,
    date: 'Yes, I would like that. Somewhere with people around, and I will actually be there.',
  }[r.id];
  return { ...chat, level: chat.level + 1, messages: [...chat.messages, { from: 'them', text: line, special: r.label }] };
}

/* ── The date ───────────────────────────────────────────────────────────── */
const PLACES = {
  food: ['A busy weekend food market', 'You can leave after one coffee or stay for lunch.'],
  music: ['A free lunchtime concert', 'An hour long, with something to talk about after.'],
  nature: ['The botanical garden, main path', 'Walking side by side is easier than staring across a table.'],
  books: ['A bookshop with a cafe', 'Choose a book for each other. It says a lot.'],
  travel: ['The main station cafe', 'Bright, busy, and easy for both of you to get home from.'],
  film: ['An afternoon cinema, then coffee', 'Meet for the coffee first, so you can still change your mind.'],
  art: ['A small museum, in the afternoon', 'Pick the strangest thing in the room and defend it.'],
  games: ['A board game cafe', 'You learn a lot from how someone loses.'],
};

export function planDate(chat, shared) {
  const ids = [...new Set([...shared, ...chat.person.interests])].slice(0, 3);
  return ids.map((id) => ({ id, place: PLACES[id][0], why: PLACES[id][1] }));
}

export const SLOTS = ['Saturday, 11:00', 'Saturday, 15:00', 'Sunday, 14:00'];

export function friendNote(name, plan, slot) {
  return `I am meeting ${name} for a first date. ${plan.place}, ${slot}. I will message you when I get there and when I leave. If you have not heard from me two hours in, please call.`;
}

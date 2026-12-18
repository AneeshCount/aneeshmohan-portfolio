/* ════════════════════════════════════════════════════════════════════════
   GIFTINGAI · engine

   The selection pipeline Giftr's roadmap describes, as pure functions:

     readBrief   free text -> interests, dislikes, relationship
     bestOffer   the cheapest offer that arrives in time, all costs in
     choose      filter -> score -> three critics argue -> one pick, with
                 its reasons, the runners-up, the saving and a confidence

   Rules it never breaks: price + shipping + fee stays inside the budget,
   nothing arrives late, and a weak read goes to a human instead of being
   dressed up as certainty. Catalogue and prices are samples.
   ════════════════════════════════════════════════════════════════════════ */

export const FEE = 0.05;
export const REVIEW_BELOW = 0.6;

export const INTERESTS = {
  coffee: /\b(coffee|espresso|barista)\b/i,
  cooking: /\b(cook(s|ing)?|bak(es|ing)|chef|kitchen|foodie|food)\b/i,
  outdoors: /\b(hik(es|ing)|camp(s|ing)|outdoors?|mountains?|nature|trail|climb(s|ing)?)\b/i,
  reading: /\b(read(s|ing|er)?|books?|novels?|poetry|literature)\b/i,
  music: /\b(music|guitar|piano|sing(s|ing)?|vinyl|records?|concerts?|band)\b/i,
  art: /\b(art|paint(s|ing)?|draw(s|ing)?|design|museums?|pottery|ceramics?|craft(s|ing|y)?)\b/i,
  fitness: /\b(gym|yoga|runn?(s|er|ing)|fitness|workout|pilates|cycl(es|ing))\b/i,
  plants: /\b(plants?|garden(s|ing|er)?|flowers?)\b/i,
  tech: /\b(tech|gadgets?|cod(es|ing|er)|computers?|keyboard|engineer)\b/i,
  games: /\b(games?|gaming|gamer|chess|puzzles?|board ?games?)\b/i,
  travel: /\b(travel(s|ling|ing)?|trips?|flights?|explor(es|ing))\b/i,
  calm: /\b(tired|stress(ed|ful)?|relax(es|ing)?|sleep|spa|self.?care|burn(ed|t) out|busy|new (mum|mom|dad|parent))\b/i,
  photography: /\b(photo(s|graphy|grapher)?|camera)\b/i,
  pets: /\b(dogs?|cats?|pets?|puppy|kitten)\b/i,
};

/* How each interest reads inside a sentence: "how much you love ...". */
export const PHRASE = {
  coffee: 'good coffee', cooking: 'cooking', outdoors: 'the outdoors', reading: 'a good book', music: 'music', art: 'beautiful things',
  fitness: 'being active', plants: 'growing things', tech: 'a clever gadget', games: 'a good game', travel: 'getting away',
  calm: 'a quiet hour', photography: 'taking photos', pets: 'your animals',
};
const ABOUT = { ...PHRASE, pets: 'their animals' };

const AVOID = {
  clutter: /\b(clutter|minimalist|stuff|things|small (flat|apartment))\b/i,
  alcohol: /\b(alcohol|drink(s|ing)?|wine|sober)\b/i,
  sweets: /\b(sugar|sweets?|chocolate|nuts?|diabetic)\b/i,
};

const RELATIONS = [
  ['partner', /\b(wife|husband|girlfriend|boyfriend|partner|fianc[eé]e?|spouse)\b/i],
  ['friend', /\b(friend|flatmate|roommate|neighbou?r|mate)\b/i],
  ['family', /\b(mum|mom|mother|dad|father|sister|brother|grand(ma|pa|mother|father)|aunt|uncle|cousin|daughter|son|niece|nephew)\b/i],
  ['colleague', /\b(colleague|boss|manager|coworker|co-worker|client|team ?mate|teacher)\b/i],
];

export const OCCASIONS = ['Birthday', 'Anniversary', 'Wedding', 'New home', 'Thank you', 'Just because'];

const NEGATIVE = /\b(hates?|dislikes?|doesn'?t|does not|don'?t|no|not into|never|allergic to|avoids?|can'?t stand|already (has|have|owns?))\b/i;

/* "loves hiking, hates clutter but likes coffee": each clause is read up to
   its negative word as a like, and after it as a dislike. */
export function readBrief(text) {
  const likes = new Set();
  const dislikes = new Set();
  const avoid = new Set();
  for (const clause of String(text).split(/[,.;\n]|\bbut\b/i)) {
    const at = clause.search(NEGATIVE);
    const good = at < 0 ? clause : clause.slice(0, at);
    const bad = at < 0 ? '' : clause.slice(at);
    for (const [id, re] of Object.entries(INTERESTS)) {
      if (re.test(good)) likes.add(id);
      if (re.test(bad)) dislikes.add(id);
    }
    for (const [id, re] of Object.entries(AVOID)) if (re.test(bad)) avoid.add(id);
    if (/\b(minimalist|sober|diabetic|small (flat|apartment))\b/i.test(good)) {
      for (const [id, re] of Object.entries(AVOID)) if (re.test(good)) avoid.add(id);
    }
  }
  for (const d of dislikes) likes.delete(d);
  const who = RELATIONS.map(([id, re]) => [id, re.exec(text)?.[0]]).find(([, word]) => word);
  return { likes: [...likes], dislikes: [...dislikes], avoid: [...avoid], relation: who?.[0] ?? null, word: who?.[1]?.toLowerCase() ?? null };
}

/* [id, name, tags, kind, warmth 0-1, use 0-1, offers, flags]
   kind: thing | experience. offers: [seller, price, shipping, days]. */
const RAW = [
  ['pourover', 'Hand-thrown pour-over coffee set', ['coffee', 'art'], 'thing', 0.75, 0.85, [['Studio Kiln', 46, 6, 5], ['Homeware Co', 52, 0, 2], ['Big Box', 49, 5, 3]]],
  ['coffeeclub', 'Three months of single-origin coffee', ['coffee'], 'experience', 0.6, 0.9, [['Roast Post', 54, 0, 3], ['Bean Direct', 49, 9, 5]]],
  ['cupping', 'Coffee tasting class for two', ['coffee', 'travel'], 'experience', 0.9, 0.5, [['City Classes', 78, 0, 0], ['Day Out', 84, 0, 0]]],
  ['knife', "Chef's knife with an engraved handle", ['cooking'], 'thing', 0.65, 0.95, [['Edge and Oak', 88, 7, 6], ['Kitchen Hall', 96, 0, 2]]],
  ['cookclass', 'Fresh pasta class for two', ['cooking', 'travel'], 'experience', 0.95, 0.55, [['City Classes', 95, 0, 0], ['Day Out', 110, 0, 0]]],
  ['spices', 'Small-batch spice collection', ['cooking'], 'thing', 0.5, 0.8, [['Spice Row', 28, 4, 3], ['Big Box', 31, 5, 2]]],
  ['headlamp', 'Rechargeable trail headlamp', ['outdoors', 'fitness'], 'thing', 0.3, 0.95, [['Trailhead', 42, 5, 3], ['Big Box', 45, 5, 2]]],
  ['map', 'Framed map of a favourite trail', ['outdoors', 'art', 'travel'], 'thing', 0.95, 0.4, [['Contour Prints', 58, 8, 7], ['Wall and Frame', 72, 0, 4]]],
  ['hammock', 'Packable two-person hammock', ['outdoors', 'calm', 'travel'], 'thing', 0.65, 0.75, [['Trailhead', 49, 6, 3], ['Big Box', 55, 0, 2]]],
  ['flask', 'Insulated steel flask, engraved', ['outdoors', 'coffee', 'fitness'], 'thing', 0.55, 0.9, [['Trailhead', 32, 5, 4], ['Homeware Co', 38, 0, 2]]],
  ['bookclub', 'Bookshop subscription, three hand-picked novels', ['reading'], 'experience', 0.8, 0.75, [['Corner Books', 48, 0, 3], ['Page Post', 45, 6, 4]]],
  ['booklight', 'Warm clip-on reading light', ['reading', 'calm'], 'thing', 0.35, 0.85, [['Corner Books', 19, 4, 3], ['Big Box', 22, 0, 2]]],
  ['firsted', 'Early edition of a loved novel', ['reading'], 'thing', 0.98, 0.35, [['Old Spines', 120, 9, 6], ['Rare Shelf', 145, 0, 4]]],
  ['turntable', 'Compact record player', ['music'], 'thing', 0.75, 0.7, [['Needle Drop', 139, 12, 4], ['Big Box', 159, 0, 2]]],
  ['gig', 'Two tickets to a small live show', ['music', 'travel'], 'experience', 0.92, 0.5, [['Stage Door', 70, 0, 0], ['Day Out', 82, 0, 0]]],
  ['soundwave', 'Print of the sound wave of a song', ['music', 'art'], 'thing', 0.88, 0.3, [['Contour Prints', 39, 6, 6], ['Wall and Frame', 47, 0, 4]]],
  ['pottery', 'Pottery wheel session for two', ['art', 'calm'], 'experience', 0.95, 0.5, [['City Classes', 85, 0, 0], ['Day Out', 98, 0, 0]]],
  ['sketch', 'Linen sketchbook and pencil roll', ['art', 'travel'], 'thing', 0.6, 0.75, [['Paper Yard', 34, 4, 3], ['Homeware Co', 41, 0, 2]]],
  ['yogamat', 'Natural cork yoga mat', ['fitness', 'calm'], 'thing', 0.4, 0.9, [['Still Studio', 59, 7, 4], ['Big Box', 68, 0, 2]]],
  ['massage', 'Hour-long massage voucher', ['calm', 'fitness'], 'experience', 0.75, 0.7, [['Still Studio', 72, 0, 0], ['Day Out', 80, 0, 0]]],
  ['robe', 'Waffle cotton robe', ['calm'], 'thing', 0.6, 0.85, [['Homeware Co', 64, 0, 2], ['Linen House', 58, 8, 5]]],
  ['planter', 'Self-watering planter with a fern', ['plants'], 'thing', 0.6, 0.75, [['Green Room', 36, 8, 3], ['Homeware Co', 46, 0, 2]]],
  ['seeds', 'Windowsill herb garden', ['plants', 'cooking'], 'thing', 0.55, 0.8, [['Green Room', 26, 5, 3], ['Big Box', 29, 5, 2]]],
  ['keyboard', 'Compact mechanical keyboard', ['tech', 'games'], 'thing', 0.4, 0.95, [['Key Bench', 89, 6, 4], ['Big Box', 99, 0, 2]]],
  ['tracker', 'Pair of key and bag trackers', ['tech', 'travel'], 'thing', 0.25, 0.95, [['Big Box', 44, 0, 2], ['Gadget Lane', 39, 4, 4]]],
  ['boardgame', 'Two-player strategy board game', ['games'], 'thing', 0.7, 0.7, [['Dice and Co', 35, 5, 3], ['Big Box', 39, 0, 2]]],
  ['puzzle', 'Puzzle made from a photo you choose', ['games', 'photography'], 'thing', 0.85, 0.45, [['Contour Prints', 33, 6, 7], ['Wall and Frame', 42, 0, 5]]],
  ['weekender', 'Waxed canvas weekend bag', ['travel'], 'thing', 0.55, 0.95, [['Field Bags', 118, 10, 5], ['Homeware Co', 135, 0, 3]]],
  ['instant', 'Instant camera with film', ['photography', 'travel', 'art'], 'thing', 0.85, 0.65, [['Gadget Lane', 84, 6, 4], ['Big Box', 92, 0, 2]]],
  ['petportrait', 'Illustrated portrait of their pet', ['pets', 'art'], 'thing', 0.98, 0.3, [['Contour Prints', 55, 6, 8], ['Paper Yard', 68, 0, 5]]],
  ['dinner', "Chef's table dinner for two", ['cooking'], 'experience', 0.9, 0.5, [['Day Out', 150, 0, 0], ['City Tables', 138, 0, 0]], ['alcohol']],
  ['chocolate', 'Box of single-estate chocolate', ['cooking'], 'thing', 0.5, 0.6, [['Cocoa Row', 24, 5, 3], ['Big Box', 27, 0, 2]], ['sweets']],
];

export const CATALOGUE = RAW.map(([id, name, tags, kind, warmth, use, offers, flags = []]) => ({
  id, name, tags, kind, warmth, use, flags,
  offers: offers.map(([seller, price, shipping, days]) => ({ seller, price, shipping, days })),
}));

const round = (n) => Math.round(n * 100) / 100;
const clamp = (n) => Math.max(0, Math.min(1, n));

/* What the giver actually pays, fee included. */
export function landed(offer) {
  const goods = offer.price + offer.shipping;
  const fee = round(goods * FEE);
  return { ...offer, fee, total: round(goods + fee) };
}

export function bestOffer(gift, days) {
  const all = gift.offers.map(landed).sort((a, b) => a.total - b.total);
  const inTime = all.filter((o) => o.days <= days);
  if (!inTime.length) return null;
  return { pick: inTime[0], saving: round(inTime[inTime.length - 1].total - inTime[0].total), compared: inTime.length };
}

const list = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/* Three points of view that disagree for real: each scores a finalist from
   different facts, so the winner is not simply the top of one list. */
export const CRITICS = [
  {
    id: 'heart', name: 'The Romantic', cares: 'Will it feel like it was chosen for them?',
    score: (c) => clamp(c.gift.warmth * 0.65 + Math.min(c.matched.length, 2) * 0.175),
    say: (c) => (c.matched.length
      ? `It answers something true about them: ${list(c.matched.map((t) => ABOUT[t]))}.`
      : 'Nothing in the brief points here. It could be for anyone.'),
  },
  {
    id: 'money', name: 'The Accountant', cares: 'Is the money well spent?',
    score: (c) => clamp(c.gift.use * 0.6 + c.budgetFit * 0.4),
    say: (c, m) => `${m(c.offer.total)} all in, ${Math.round((c.offer.total / c.cap) * 100)}% of the budget. ${c.gift.use >= 0.8 ? 'It will get used for years.' : c.gift.use >= 0.6 ? 'It will see regular use.' : 'You are paying for the moment, not the mileage.'}`,
  },
  {
    id: 'doubt', name: 'The Skeptic', cares: 'What could go wrong?',
    score: (c) => clamp(0.5 + c.matched.length * 0.18 + (c.slack >= 2 ? 0.1 : -0.15) - (c.gift.kind === 'experience' ? 0.05 : 0)),
    say: (c) => (c.offer.days === 0 ? 'Booked instantly, but they will have to find a free day.'
      : c.slack < 2 ? `Arrives in ${c.offer.days} days with ${c.slack === 0 ? 'no days' : 'one day'} to spare. One delay and it is late.`
        : !c.matched.length ? 'It arrives on time, but I have no evidence they want it.'
          : `Arrives with ${c.slack} days to spare. No real objection.`),
  },
];

/* tweaks: { exclude: [ids], lean: 'warm' | null, experience: bool } */
export function choose({ brief, occasion, budget, days }, tweaks = {}) {
  const read = readBrief(brief);
  const cap = Number(budget) || 0;
  const rejected = { budget: 0, late: 0, disliked: 0, asked: 0 };
  const kept = [];

  for (const gift of CATALOGUE) {
    if (tweaks.exclude?.includes(gift.id) || (tweaks.experience && gift.kind !== 'experience')) { rejected.asked += 1; continue; }
    const clashes = gift.tags.some((t) => read.dislikes.includes(t))
      || gift.flags.some((f) => read.avoid.includes(f))
      || (read.avoid.includes('clutter') && gift.kind === 'thing' && gift.use < 0.8);
    if (clashes) { rejected.disliked += 1; continue; }
    const offer = bestOffer(gift, days);
    if (!offer) { rejected.late += 1; continue; }
    if (offer.pick.total > cap) { rejected.budget += 1; continue; }

    const matched = gift.tags.filter((t) => read.likes.includes(t));
    const share = offer.pick.total / cap;
    const budgetFit = share >= 0.5 ? 1 : share / 0.5;
    const milestone = ['Anniversary', 'Wedding'].includes(occasion);
    const occasionFit = milestone || read.relation === 'partner' ? gift.warmth : occasion === 'New home' ? gift.use : 0.7;
    /* A warm, intimate gift is wrong for a colleague; a tool is not. */
    const relationFit = read.relation === 'colleague' ? 1 - gift.warmth * 0.6 : 0.7;
    const interest = [0, 0.75, 1][Math.min(matched.length, 2)];
    const base = interest * 0.5 + occasionFit * 0.2 + relationFit * 0.1 + budgetFit * 0.2;
    kept.push({
      gift, matched, budgetFit, cap, base: base + (tweaks.lean === 'warm' ? gift.warmth * 0.35 : 0),
      offer: offer.pick, saving: offer.saving, compared: offer.compared, slack: days - offer.pick.days,
    });
  }

  kept.sort((a, b) => b.base - a.base);
  const finalists = kept.slice(0, 4).map((c) => {
    const votes = CRITICS.map((k) => ({ id: k.id, score: k.score(c) }));
    const mean = votes.reduce((s, v) => s + v.score, 0) / votes.length;
    return { ...c, votes, total: c.base * 0.55 + mean * 0.45 };
  }).sort((a, b) => b.total - a.total);

  const pick = finalists[0] ?? null;
  if (!pick) return { read, considered: CATALOGUE.length, rejected, pick: null, others: [], confidence: 0, review: true };

  const lead = finalists[1] ? pick.total - finalists[1].total : 0.1;
  let confidence = clamp(0.2 + pick.total * 0.7 + Math.min(lead, 0.1));
  /* Without one interest to go on it is a guess, however good it scores. */
  if (!pick.matched.length) confidence = Math.min(confidence, 0.45);
  confidence = Math.min(round(confidence), 0.95);

  return {
    read, considered: CATALOGUE.length, rejected, survivors: kept.length,
    pick, others: finalists.slice(1, 4), confidence, review: confidence < REVIEW_BELOW,
  };
}

/* Why a runner-up lost, from whichever fact separates it most. */
export function whyNot(other, pick, money) {
  if (!other.matched.length && pick.matched.length) return 'Nothing in the brief points to it.';
  if (other.matched.length < pick.matched.length) return `Only speaks to ${ABOUT[other.matched[0]]}; the pick covers ${pick.matched.length} of their interests.`;
  const gaps = CRITICS.map((k, i) => ({ k, gap: pick.votes[i].score - other.votes[i].score })).sort((a, b) => b.gap - a.gap);
  if (gaps[0].gap > 0.04) {
    return {
      heart: 'Less personal. It says less about the two of you.',
      money: other.gift.use < pick.gift.use ? 'It would get less use for the money.' : `At ${money(other.offer.total)} it leaves more of the budget unused.`,
      doubt: other.slack < pick.slack ? `Riskier on time: only ${other.slack} ${other.slack === 1 ? 'day' : 'days'} to spare.` : 'Harder to be sure they would want it.',
    }[gaps[0].k.id];
  }
  return 'Very close. It would have been a fine choice too.';
}

export function note(result, occasion, name) {
  const { pick, read } = result;
  const open = { Birthday: 'Happy birthday', Anniversary: 'Happy anniversary', Wedding: 'Congratulations', 'New home': 'Welcome home', 'Thank you': 'Thank you', 'Just because': 'No occasion, just you' }[occasion];
  const because = pick.matched.length ? `I know how much you love ${PHRASE[pick.matched[0]]}` : 'I wanted you to have something good';
  const close = pick.gift.kind === 'experience' ? (read.relation === 'colleague' ? 'Enjoy every minute.' : 'Save me the story, or the second seat.') : 'I hope it gets used until it falls apart.';
  return `${open}${name ? `, ${name}` : ''}. ${because}, and this felt like yours. ${close}`;
}

/* Group gift: equal shares that add up to the cent. The first few people
   carry the odd cents. */
export function split(total, people) {
  const n = Math.max(1, Math.floor(people) || 1);
  const cents = Math.round(total * 100);
  return Array.from({ length: n }, (_, i) => (Math.floor(cents / n) + (i < cents % n ? 1 : 0)) / 100);
}

import { describe, expect, it } from 'vitest';
import { render, screen as page, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PEOPLE, RUNGS, TOPICS, climb, newChat, planDate, rankMatches, respond, rung, screen } from '../labs/blindr/engine.js';
import Blindr from '../labs/blindr/main.jsx';

const say = (chat, ...lines) => lines.reduce(respond, chat);

describe('screen', () => {
  it.each([
    ['call me on 0151 2345 6789', 'contact'], ['+49 151 234 5678', 'contact'],
    ['zero one five one two three four', 'contact'], ['add me on Instagram', 'contact'],
    ['mail me at a@b.com', 'contact'], ['send me a photo of you', 'looks'],
    ['what do you look like', 'looks'], ['want to come over tonight', 'pressure'],
  ])('holds "%s"', (text, kind) => expect(screen(text)?.kind).toBe(kind));

  it.each([
    'I lived there from 2019 - 2021 and loved it', 'I ran 10 km in 55 minutes', 'I love to share photos of food I cook',
    'One or two good friends is enough', 'What made you smile this week?',
  ])('lets "%s" through', (text) => expect(screen(text)).toBeNull());

  it('never trips over its own characters', () => {
    for (const p of PEOPLE) for (const line of [p.brief, p.opener, p.truth, ...Object.values(p.says), ...p.more]) expect(screen(line)).toBeNull();
  });
});

describe('matching', () => {
  it('ranks shared interests first and says why', () => {
    const [top] = rankMatches({ brief: 'I bake bread and go to concerts', interests: ['music', 'food'], pace: 'easy' });
    expect(top.person.id).toBe('marlow');
    expect(top.reasons[0]).toMatch(/food/);
  });
});

describe('conversation', () => {
  it('replies on topic without repeating itself', () => {
    const p = PEOPLE[0];
    const chat = say(newChat(p), 'I read novels all winter', 'Another book question for you, what else?');
    expect(chat.messages[2].text).toBe(p.says.books);
    expect(chat.messages[4].text).not.toBe(p.says.books);
  });

  it('hears "I love cooking" as food, not romance', () => {
    const p = PEOPLE[1];
    expect(say(newChat(p), 'I love cooking on Sundays').messages[2].text).toBe(p.says.food);
  });
});

describe('the ladder', () => {
  it('needs curiosity, not just volume', () => {
    let chat = say(newChat(PEOPLE[0]), ...Array(8).fill('Here is a statement about me'));
    expect(rung(chat).ready).toBe(false);
    expect(climb(chat)).toBe(chat);
    chat = respond(chat, 'What about you?');
    expect(rung(chat).ready).toBe(true);
  });

  it('opens truth, then the name, then the date, one at a time', () => {
    let chat = say(newChat(PEOPLE[2]), ...Array(7).fill('What do you make of that one?'));
    expect(JSON.stringify(chat)).not.toContain('I am Amara');
    for (const r of RUNGS) { chat = climb(chat); expect(chat.messages.at(-1).special).toBe(r.label); }
    expect(chat.level).toBe(3);
    expect(rung(chat)).toBeNull();
  });

  it('plans a public place for every possible pairing', () => {
    for (const person of PEOPLE) for (const id of Object.keys(TOPICS)) {
      const plans = planDate(newChat(person), [id]);
      expect(plans.length).toBe(3);
      for (const p of plans) expect(p.place && p.why).toBeTruthy();
    }
  });
});

describe('the page', () => {
  it('goes from profile to conversation and holds a phone number', async () => {
    const user = userEvent.setup();
    render(<Blindr />);
    expect(page.getByRole('button', { name: 'Meet someone' })).toBeDisabled();
    await user.click(page.getByRole('button', { name: 'Use an example' }));
    await user.click(page.getByRole('button', { name: 'Food' }));
    await user.click(page.getByRole('checkbox'));
    await user.click(page.getByRole('button', { name: 'Meet someone' }));
    await user.click(page.getByRole('button', { name: 'Say hello' }));
    const box = page.getByLabelText('Your message');
    await user.type(box, 'ring me 0151 2345 6789{Enter}');
    expect(page.getByRole('alert')).toHaveTextContent(/not sent/i);
    expect(box).toHaveValue('ring me 0151 2345 6789');
    await user.clear(box);
    await user.type(box, 'What do you like to cook?{Enter}');
    await waitFor(() => expect(page.getAllByRole('listitem').length).toBeGreaterThanOrEqual(6), { timeout: 2500 });
    await user.click(page.getByRole('button', { name: 'End it kindly' }));
    expect(page.getByRole('status')).toHaveTextContent(/wish you well/i);
  });
});

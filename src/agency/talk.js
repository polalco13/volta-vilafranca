// What Mercè Vilars says, and what one can answer. Pure: page() knows nothing of the screen or the game, and says what each answer leads to.
import { LOOT } from '../bank/heist.js';
import { euros } from './homes.js';
import { LISTINGS, listingOf, rooms } from './listing.js';

export const AGENT = 'Mercè Vilars', OFFICE = 'Àngels & Vilars';
/** What one visit to the vault brings at most. */
export const ROBBERY = Object.values(LOOT).reduce((sum, { worth, n }) => sum + worth * n, 0);
const each = h => euros(Math.round(h.price / h.m2));

const COPY = {
  tarongers: {
    the: 'Casa dels Tarongers', pitch: 'It’s the cosiest: an orange-tree courtyard, a pool and a gallery with the city at your feet.',
    area: 'Avinguda de Pearson is one of the quiet ones in Pedralbes. At night you might hear the crickets.',
    before: 'It’s open: stroll round the garden, walk in, take a dip if you like. Sleeping over, not yet.',
    price: h => `It’s ${h.m2} square metres: ${each(h)} each, in Pedralbes! Don’t say it too loud.`,
  },
  'atic-gracia': {
    the: 'the Passeig de Gràcia penthouse', pitch: 'Twenty floors above the Jardinets, with its own lift. At dusk the terrace alone is worth it.',
    area: 'Step outside and you’re in the Jardinets, right by the Diagonal. It doesn’t get more central.',
    before: 'Take the lift and have a proper look: living room, suite and terrace. Sleeping over, not yet.',
    price: () => 'You’re paying for the views and for nobody above you. There isn’t another one like it on the Passeig.',
  },
  'villa-lorda': {
    the: 'Vil·la Lorda', pitch: 'It’s the jewel in our window: a 32-metre pool, a helipad and the sea beyond.',
    area: 'It’s up on the ridge, at the very top of Pedralbes: silence, clean air and nothing in front.',
    before: 'Go up the steps: the garden, the pool and the house are open to visitors. The bed isn’t, for now.',
    price: h => `It’s ${h.m2} square metres of house, the pool and a helipad. Plus the view, which isn’t in the deeds.`,
  },
};

export const salute = hour => hour >= 6 && hour < 14 ? 'Good morning' : hour >= 14 && hour < 20 ? 'Good afternoon' : 'Good evening';

/** w: { owned, visits, told, met, greeted, hour, balance }. met: she has been here before; told: homes already talked about after a visit. */
const seen = w => LISTINGS.filter(h => w.visits[h.id] === 'done' && !w.owned.includes(h.id) && !w.told.includes(h.id)).pop();

/** What she calls out when somebody comes in. */
export function welcome(w) {
  const hi = salute(w.hour);
  if (seen(w)) return `${hi}! Back already? Do tell.`;
  if (w.owned.length) return `${hi}! Always nice to see a familiar face.`;
  return w.met ? `${hi} again! Come in, come in.` : `${hi}! Come in, make yourself at home.`;
}

/** Where a conversation begins: after a visit, with one still to make, as a client, or for the first time. */
export function begin(w) {
  const done = seen(w); if (done) return { at: 'hello', home: done.id };
  const left = LISTINGS.filter(h => !w.owned.includes(h.id));
  const asked = left.filter(h => w.visits[h.id] === 'asked').pop(), mine = LISTINGS.filter(h => w.owned.includes(h.id)).pop();
  return { at: 'hello', home: left.length ? (asked ?? mine)?.id : undefined };
}

/** One card: { title, text, small, rows, table, options }. An option leads to another card (to), asks the game for something first (act: visit, gps, buy), or ends the talk (quit). table: she shows the model. */
export function page(s, w) {
  const h = s.home && listingOf(s.home), c = h && COPY[h.id], own = h && w.owned.includes(h.id), left = LISTINGS.filter(o => !w.owned.includes(o.id)), short = h ? h.price - w.balance : 0;
  const to = (text, at, more) => ({ text, to: { home: s.home, ...more, at } }), bye = text => ({ text, quit: true });
  const others = (text = left.length === LISTINGS.length ? 'See the houses' : 'See the others') => ({ text, to: { at: 'homes' } });
  const visit = text => ({ text: text ?? (w.visits[h.id] === 'done' ? 'Visit it again' : w.visits[h.id] === 'asked' ? 'Put the visit back on my GPS' : 'I’d like to visit it'), act: 'visit', to: { at: 'visit', home: h.id } });
  const way = text => ({ text, act: 'gps', to: { at: 'marked', home: h.id } });
  // always the last answer of its card: see 'confirm'
  const buy = (text = 'Buy it') => ({ ...to(text, short > 0 ? 'short' : 'confirm'), note: short > 0 ? `You’re ${euros(short)} short` : euros(h.price) });
  const say = (text, options, more) => ({ title: h ? h.name : OFFICE, text, options, ...more });

  switch (s.at) {
    case 'hello': {
      const hi = w.greeted ? '' : `${salute(w.hour)}! `;
      if (!left.length) return say(hi + 'I’ve nothing left to sell you: you own all three. Shall we go over them?', [others('Yes, show me'), bye('Just dropped by to say hello')]);
      if (!h) return say(hi + (w.met ? 'What shall we look at today?' : `Welcome to ${OFFICE}. I’m Mercè. What can I show you?`), [others('Which houses do you have?'), to('What would you recommend?', 'advice'), bye('Just looking, thanks')]);
      if (own) return say(hi + `How are things at ${c.the}? If you want more room, I still have some.`, [others(), to('What can I do there?', 'after'), bye('Wonderful, thank you')]);
      if (w.visits[h.id] === 'done') return say(hi + `What did you think of ${c.the}?`, [to('I still have questions', 'ask'), others('Show me the others'), buy('I love it: I’ll take it')]);
      return say(hi + `Haven’t you been to see ${c.the} yet? The door is open.`, [way('Show me the way again'), to('I have a question first', 'ask'), others('I’ll look at the others')]);
    }
    case 'advice': {
      const can = left.filter(o => o.price <= w.balance).pop(), pick = can ?? left[0], { the } = COPY[pick.id];
      return say(can ? `With what you have, I wouldn’t think twice: ${the}.` : `I’d start with ${the}: it’s the gentlest price I have. And looking is free.`, [to('Show it to me', 'home', { home: pick.id }), others('I’d rather see them all')]);
    }
    case 'homes':
      return { title: OFFICE, table: true, text: left.length ? 'I handle three, and no two are alike. Which one shall I show you on the model?' : 'Don’t the three look good together? Which one shall we talk about?',
        options: [...LISTINGS.map(o => ({ text: o.name, note: w.owned.includes(o.id) ? 'Yours' : euros(o.price), to: { at: 'home', home: o.id } })), bye('That’s all, thanks')] };
    case 'home':
      if (own) return say('You already have the keys to this one. Do you need anything?', [to('What can I do there?', 'after'), way('Put it on my GPS'), others('Look at the others')], { table: true });
      return say(c.pitch, [to('I have a question', 'ask'), visit(), others('Look at the others'), buy()], {
        table: true, small: `${h.text} ${h.visit}`, rows: [[h.street, h.area], [rooms(h), `${h.m2} m²`], [h.features.join(' · '), ''], ['Price', euros(h.price)]], sum: true,
      });
    case 'ask': {
      const L = [to('What’s the area like?', 'area'), ...own ? [] : [to('What can I do there without buying?', 'before')], to(own ? 'What can I do there?' : 'And once it’s mine?', 'after'), ...own ? [] : [to('Why does it cost that much?', 'price')], to('Back', 'home')];
      return say('Ask away, that’s what I’m here for.', L);
    }
    case 'area': case 'before': case 'after': case 'price':
      return say(s.at === 'after' ? own ? 'Sleep until morning, by the bed. And your next game starts at its door.' : 'You’ll sleep until morning, by the bed. And your next game will start at its door.' : s.at === 'price' ? c.price(h) : c[s.at],
        own ? [to('Another question', 'ask'), way('Put it on my GPS'), bye('That’s all, thanks')] : [to('Another question', 'ask'), visit(), buy()]);
    case 'visit': return say('Done! I’ll leave the door open, and the way is on your GPS. Come back and tell me.', [bye('I’m on my way'), to('I have a question first', 'ask'), others('See the others')]);
    case 'marked': return say('The door is on your GPS now. Anything else?', [bye('No, I’m off'), to('I have a question', 'ask'), others(left.length ? 'See the others' : 'Back to the houses')]);
    // Signing is neither the first answer nor the last: whoever presses E twice, or clicks twice on "Buy it", has not paid.
    case 'confirm': return say(`That’s ${euros(h.price)}. You’ll have ${euros(w.balance - h.price)} left. Shall we sign?`, [to('Let me think about it', 'home'), { text: 'Sign and pay', note: euros(h.price), act: 'buy' }, others('Look at the others')]);
    case 'short': return say(`You’re ${euros(short)} short. No hurry: the house isn’t going anywhere.`, [to('How could I earn it?', 'earn'), visit('I’ll visit it meanwhile'), others('Look at the others')]);
    case 'earn':
      return say(short <= 12000 ? 'You’re nearly there: a few races or taxi rides will do it.' : `Races pay well and taxi rides add up. There’s ${euros(ROBBERY)} at Banc Barcelona… but you didn’t hear it from me.`,
        [visit('I’ll visit it meanwhile'), others('Look at the others'), bye('I’d better get to work')]);
    case 'keys': return say(`Congratulations! Here are the keys to ${c.the}. It’s all yours.`, [bye('Thank you for everything!'), way('Put it on my GPS'), to('What can I do there?', 'after')]);
  }
}
/** Her last words, by what came of the talk. */
export const parting = (what, hour) => what === 'buy' ? 'Enjoy it! And do invite me to the pool.' : what === 'visit' ? 'Enjoy the visit! Tell me all about it.' : `${hour >= 20 || hour < 6 ? 'Good night' : 'Take care'}! You know where to find me.`;

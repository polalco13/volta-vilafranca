/** Kitchens without a name of their own, for streets where no real one is near. */
export const KITCHENS = ['Bakery', 'Pizzeria', 'Chinese restaurant', 'Burger joint', 'Sushi bar'];

/** Who orders. thanks: it came warm and whole; spoilt: it did not; late: it came whole but cold. */
export const CLIENTS = [
  { name: 'A flat', model: 'old_woman', thanks: 'Still steaming. The table has been set since noon.', spoilt: 'I ordered it on a plate, not as a landscape.', late: 'I have eaten a yoghurt. I am not proud of it.' },
  { name: 'An office', model: 'office_woman', thanks: 'Best item on the agenda.', spoilt: 'Let us take this offline. All of it.', late: 'The meeting is over. Nobody knows what it was about.' },
  { name: 'A shop', model: 'shopper_woman', thanks: 'Perfect. I can eat behind the till and look busy.', spoilt: 'I could not sell this. Not even in the sales.', late: 'We closed for lunch. Without lunch.' },
  { name: 'A hotel', model: 'suit_man', thanks: 'Room service with a number plate. Very good.', spoilt: 'The guest asked for a view, not for this.', late: 'The guest has checked out.' },
  { name: 'A design studio', model: 'student_f', thanks: 'Clean, balanced, warm. We would change nothing.', spoilt: 'Bold composition. Nobody asked for bold.', late: 'We have done three versions of waiting.' },
  { name: 'A music school', model: 'student_m', thanks: 'Right on the beat. Bravo.', spoilt: 'That is free jazz. We ordered lunch.', late: 'You came in eight bars late.' },
];

/** What the panel says of the box, from a full load down to none. */
export const STATE = [[.95, 'Food whole'], [.75, 'Food shaken'], [.45, 'Food mixed'], [0, 'Food, technically']];
/** After a hard blow, the first one first. */
export const OUCH = ['The lids held. Mostly.', 'That was the sauce.', 'Starter and dessert have met.', 'It is all soup now.'];

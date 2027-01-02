// Everything the house has to say. Rules for writing here:
//  - Every fragment must fit at least two of these: a child who grew up here; a parent who lived here;
//    somebody who was never here and is making it all up. If it only fits one, rewrite it.
//  - Never confirm. Never explain. Two or three short sentences.
//  - Lonely and warm, slightly wrong. Threatening is allowed. Explaining is not.

/** id -> { title, text } as written in the journal, in the player's own hand. */
export const FRAGMENTS = {
  old_kitchen: { title: 'The kitchen', text: 'One cup, a bowl of something orange, and the coffee machine is still on. I have never been here. I know which drawer the spoons are in.' },
  old_coats: { title: 'Coats', text: 'So this is where they went. One of them is my size. There is a bus ticket in the pocket, and it hasn\'t been used.' },
  forest: { title: 'The forest', text: 'It starts where the grass stops, and it does not stop. From in there you would see every lit window. You would know who was still up.' },
  old_fire: { title: 'The fire', text: 'Somebody let it burn down and went to bed. It is only embers. I put my hands out anyway.' },
  old_dining: { title: 'Two plates', text: 'The table is laid for two, across from each other. There is a scratch where a third plate used to slide.' },
  old_bed: { title: 'The big bed', text: 'Both lamps are on. One side has been slept in, or both, close together. You can climb up from the foot end without waking anyone.' },
  old_small: { title: 'By the window', text: 'A house, and then trees, all the way to the edge of the paper. One window has been left white. I think that was for me to fill in.' },
};

export const LINES = {
  wake: ['The fire is nearly out.'],
  faucetOff: 'It stops. For a moment, so does everything else.',
  water: 'It feels like drinking the soul of the house.',
};

/** Words the owner has still to write. Shown as they are, so that nobody takes them for the real thing. */
const GAP = (what) => `[${what}: not written yet]`;

/** The cart, at both its stops, and what waits below. See five-glasses.js. */
export const CART = { verb: 'Go deeper', label: '' };
export const CAT = {
  verb: 'Interact with', label: 'the strange wise cat',
  says: ['So.. what\'s been taking you so long to find me?', GAP('what the cat says next')],
};

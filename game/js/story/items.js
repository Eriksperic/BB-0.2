// What can be carried. id -> { title, text, picture, place }. `picture` is a texture name; `place` is where it lies until it
// is taken: a prop, and the state (and part) of that prop that shows it. Taking it is an action called 'prop/state' in interactions.js.

export const ITEMS = {
  dog_whistle: {
    title: 'A whistle', text: 'Small, and made of steel. There are tooth marks on it, and they are not from a person.', picture: 'item_whistle',
    place: { prop: 'old_sideboard', state: 'whistle' },
  },
};

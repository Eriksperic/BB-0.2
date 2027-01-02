// What can be carried. id -> { title, text, picture, place, use?, explore? }. Only in the story, unless `explore` is true. `picture` is a texture name; `place` is where it lies until it
// is taken: a prop, and the state (and part) of that prop that shows it. Taking it is an action called 'prop/state' in interactions.js.
// `use`: what can be done with it from the journal, once that is closed. Never let the words say what it does.

export const ITEMS = {
  dog_whistle: {
    title: 'A whistle', text: 'Small, and made of steel. There are tooth marks on it, and they are not from a person.', picture: 'item_whistle',
    place: { prop: 'old_sideboard', state: 'whistle' },
    use: { label: 'Blow', run: (g) => {
      g.say(g.events.running === 'wolf_at_window' ? 'It does not stop.' : g.state.knows('event/wolf_at_window') ? 'Nothing. I listen for longer this time.' : 'Nothing. Not that I can hear.');
      g.state.remember('whistle_blown');
      g.events.hold('wolf_at_window', 4); // not while you are still standing there with it
    } },
  },
};

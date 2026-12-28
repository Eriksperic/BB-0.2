// The two ways to play. The plain link explores: the house, its lamps, drawers and notes, and nothing else. The story, with
// everything frightening and every puzzle, opens with the word in KEYWORD in the link: .../?story. The word only keeps it
// out of the way of whoever follows the plain link; anyone who reads this file knows it.
// A puzzle is what moves the story forward or is tied to progress. Other things to handle are in both modes: `explore: true`.

/** save: the name each mode keeps its journal under. Players have journals under these names, so they never change. */
export const MODES = { explore: { save: 'the-house/home' }, story: { save: 'the-house/story' } };
const KEYWORD = 'story';

/** search: the part of the address from the question mark on. Phones like to start a word with a capital. */
export const modeOf = (search) => ([...new URLSearchParams(search).keys()].some((k) => k.toLowerCase() === KEYWORD) ? 'story' : 'explore');

/** What of a list of items or events there is in a mode. Only what says `explore: true` is there while exploring, so that nothing slips in. */
export const offered = (list, mode) => (mode === 'story' ? list : list.filter((x) => x.explore === true));

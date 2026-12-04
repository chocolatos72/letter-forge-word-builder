// Racks and word-finding: given 7 letter tiles, which words can a player make?
// A rack is always the letters of one 7-letter word from the list, so every round
// has at least that word to find. Racks are picked in seeded order and only kept
// when they offer plenty of words, so no round is ever a dead end.
import { MIN_FINDABLE_WORDS, TILE_COUNT } from './config.js';
import { WORDS } from './words.js';
import { shuffled } from './random.js';

const SEVEN_LETTER_WORDS = WORDS.filter((word) => word.length === TILE_COUNT);

// How many of each letter a word (or rack) holds.
export function letterCounts(text) {
  const counts = {};
  for (const letter of text) counts[letter] = (counts[letter] ?? 0) + 1;
  return counts;
}

// True when `word` can be spelled from `counts` without reusing a tile.
export function canForm(word, counts) {
  const need = letterCounts(word);
  for (const letter of Object.keys(need)) {
    if ((counts[letter] ?? 0) < need[letter]) return false;
  }
  return true;
}

// Every list word a rack can spell, longest first, then alphabetical.
export function findWords(letters) {
  const counts = letterCounts(letters.join(''));
  const found = WORDS.filter((word) => canForm(word, counts));
  found.sort((a, b) => b.length - a.length || (a < b ? -1 : 1));
  return found;
}

// Pick a rack for a seeded round: try the 7-letter words in seeded order and keep
// the first rack that offers enough words and at least one long word.
export function pickRack(random) {
  const order = shuffled(SEVEN_LETTER_WORDS, random);
  for (const seedWord of order) {
    const letters = seedWord.split('');
    const words = findWords(letters);
    const hasLong = words.some((word) => word.length >= 6);
    if (words.length >= MIN_FINDABLE_WORDS && hasLong) {
      return { letters, total: words.length, words };
    }
  }
  // Unreachable in practice (the list is rich), but never hand back an empty rack.
  const letters = SEVEN_LETTER_WORDS[0].split('');
  return { letters, total: findWords(letters).length, words: findWords(letters) };
}

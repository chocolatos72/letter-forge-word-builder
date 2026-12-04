// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh game for a fixed script, so the frame is what a
// real round looks like and the same seed always gives the same frame.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

// Seconds of "thinking" between guesses in the staged scenes.
const PLAY_THINK_SECONDS = 8;
// The end scene plays fast (2s a word) so it really clears a rack and deals a
// fresh one before the clock runs out — the end frame then shows racks cleared.
const END_THINK_SECONDS = 2;

// Words the play scene finds, picked from the rack's own word list by position
// (longest first): shorter ones, so the shot still shows the hunt target as a
// goal to chase — the 7-letter word is being spelled on the wheel instead.
const PLAY_PICKS = [3, 8, 12, 15];

// Tile indices spelling the first `count` letters of `word` on the wheel,
// respecting duplicate letters by taking the first free tile of each letter.
function tileIndicesFor(word, displayLetters, count) {
  const used = new Set();
  const indices = [];
  for (const letter of word.slice(0, count)) {
    const index = displayLetters.findIndex((tile, i) => tile === letter && !used.has(i));
    if (index === -1) break;
    used.add(index);
    indices.push(index);
  }
  return indices;
}

/**
 * Set `game` to the named scene (start, play or end; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, game, random) {
  if (name !== 'play' && name !== 'end') {
    return { screen: SCREEN_TITLE, best: 0 };
  }
  game.reset();
  const words = game.state.allWords;
  if (name === 'play') {
    for (const pick of PLAY_PICKS) {
      const word = words[pick];
      if (!word) break;
      game.guess(word);
      game.tick(PLAY_THINK_SECONDS);
    }
    // Stage a mid-drag: the first three letters of the 7-letter target word
    // tapped on the wheel, drag line drawn through them.
    const target = words[0] ?? '';
    const indices = tileIndicesFor(target, game.state.displayLetters, 3);
    game.state.selected = indices;
    game.setCurrent(indices.map((index) => game.state.displayLetters[index]).join(''));
    return { screen: SCREEN_PLAY, best: game.state.score };
  }
  // End scene: play the rack's words, longest first, until the clock runs out.
  // Re-read the word list each step: clearing a rack deals a fresh one, and the
  // scene must keep playing on the new rack, not the old list.
  let guard = 0;
  while (game.state.screen === SCREEN_PLAY && guard < 200) {
    guard += 1;
    const remaining = game.state.allWords.filter((word) => !game.state.foundSet.has(word));
    if (remaining.length === 0) break;
    game.guess(remaining[0]);
    game.tick(END_THINK_SECONDS);
  }
  if (game.state.screen === SCREEN_PLAY) game.tick(game.state.timeLeft);
  const over = game.state.screen === SCREEN_OVER;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: game.state.score };
}

// Letter Forge: the numbers that shape one round. Every rule the player sees on the
// title screen comes from here, so the text and the game can never drift apart.
export const GAME_NAME = 'Letter Forge';
export const TAGLINE = 'Build words in 90 seconds.';
export const ROUND_SECONDS = 90;
export const TILE_COUNT = 7;
export const MIN_WORD = 3;
export const MAX_WORD = 7;

// Points for a word of each length, before the combo multiplier.
export const POINTS_BY_LENGTH = { 3: 30, 4: 60, 5: 100, 6: 150, 7: 220 };
// Bonus when a word uses every tile on the rack exactly once.
export const ALL_TILES_BONUS = 100;
// Combo: each valid word in a row raises the multiplier, capped here; one wrong
// word (or a shuffle) drops it back to x1.
export const COMBO_CAP = 3;
// Hint: reveals a word you have not found yet. It costs points and is limited.
export const HINT_COST = 50;
export const HINTS_PER_ROUND = 2;
// Bonus on top of a word's normal score when it is the rack's first 7-letter
// word found — the hunt target that gives every round a goal to chase.
export const TARGET_BONUS = 150;
// A round's rack must offer at least this many findable words, and at least one
// word of 6 letters or more, or the seed is skipped for the next one.
export const MIN_FINDABLE_WORDS = 20;
// The play screen is built for a 1280x720 desktop window; the first view must fit.
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;
export const BEST_KEY = 'letter-forge-best';

// The rules of LASTLIGHT, with no rendering and no DOM: a run is the chain so far, the letters burned
// out of the alphabet, and the clock. Every rule the player meets on screen is decided here, so the
// game, the screenshots and the tests all read the same logic.
import { WORDS, isWord, wordsStartingWith } from './dictionary.js';

/** A fresh run of `stage`: nothing lit, the whole alphabet still fuel, the clock at its start. */
export function createRun(stage) {
  return {
    stage,
    chain: [],          // [{ word, gain, burned }]
    required: null,     // the letter the next word must start with; null on the first word or after a relight
    burned: new Set(),  // letters spent: a letter burns once and never comes back
    used: new Set(),    // words already lit, so the chain never repeats one
    score: 0,
    streak: 0,
    hints: 3,
    relights: 0,
    time: stage.seconds,
    lastLen: 0,
  };
}

/** How many letters are still fuel. */
export function lettersLeft(run) {
  return 26 - run.burned.size;
}

/** Whether every letter of `word` is still unburned. */
export function allUnburned(run, word) {
  for (const ch of word) if (run.burned.has(ch)) return false;
  return true;
}

/**
 * Why `word` is refused, or null when it is good. Each refusal names what the player did and what the
 * rule wants, because the game shows this line under the letters being typed.
 */
export function refusal(run, word) {
  const stage = run.stage;
  if (!word) return { code: 'empty', message: 'TYPE A WORD FIRST' };
  if (run.used.has(word)) return { code: 'used', message: `${word.toUpperCase()} ALREADY LIT — THE TAIL NEVER REPEATS` };
  if (word.length < stage.minLen) {
    return { code: 'short', message: `TOO SHORT — ${stage.name.toUpperCase()} ASKS FOR ${stage.minLen} LETTERS` };
  }
  if (!isWord(word)) return { code: 'notword', message: `${word.toUpperCase()} IS NOT IN THE COMET'S LEXICON` };
  const dead = [...new Set(word)].filter((ch) => run.burned.has(ch));
  if (dead.length) {
    const letters = dead.map((ch) => ch.toUpperCase()).join(' & ');
    return { code: 'burned', message: `${letters} ${dead.length > 1 ? 'ARE' : 'IS'} ASH — A BURNED LETTER CANNOT BE SPELLED AGAIN` };
  }
  if (run.required && word[0] !== run.required) {
    return { code: 'letter', message: `START WITH ${run.required.toUpperCase()} — THAT IS WHERE THE LAST WORD ENDED` };
  }
  return null;
}

/** What a good word pays: long words and a run of growing words pay more. */
export function reward(run, word) {
  const stage = run.stage;
  const base = word.length * 10;
  const over = (word.length - stage.minLen) * 20;
  const streak = run.streak >= 1 ? run.streak * 15 : 0;
  const long = word.length >= 6 ? 40 : 0;
  return Math.round((base + over + streak + long) * stage.payout);
}

/**
 * Burn the word's letters into ash and answer which ones went out with it. The last letter is kept
 * alight: it is the letter the next word must start with, so it is the one the chain is carried on.
 */
function burnLetters(run, word) {
  const fresh = [];
  const keeper = word[word.length - 1];
  for (const ch of word) {
    if (ch === keeper) continue;
    if (!run.burned.has(ch)) {
      run.burned.add(ch);
      fresh.push(ch);
    }
  }
  return fresh;
}

/**
 * Light the word: the chain grows by one, its letters burn, the clock gains time. A word buys its
 * stage's bonus and one more second for every letter past the stage's floor, so a long word is
 * worth both the letters it spends and the seconds it returns.
 */
export function commit(run, word, gain) {
  const burned = burnLetters(run, word);
  const seconds = run.stage.bonus + Math.max(0, word.length - run.stage.minLen);
  run.chain.push({ word, gain, burned, seconds });
  run.used.add(word);
  run.score += gain;
  run.streak = word.length >= run.lastLen ? run.streak + 1 : 0;
  run.lastLen = word.length;
  run.required = word[word.length - 1];
  run.time = Math.min(run.stage.ceiling ?? 99, run.time + seconds);
  return { burned, gain, seconds };
}

/**
 * A dead end: the chain ended on a letter no remaining word starts with, because every such word needs
 * a letter already spent. The comet relights instead of stalling — the next word may start anywhere,
 * and eight seconds of clock burn as the price.
 */
export function isDeadEnd(run) {
  if (!run.required) return false;
  const minLen = run.stage.minLen;
  return !wordsStartingWith(run.required).some((word) => word.length >= minLen && allUnburned(run, word));
}

/**
 * Pay for a relight: the next word may start anywhere, three letters come back out of the ash in the
 * order the lexicon leans on them, and the clock pays eight seconds — four more for every relight
 * already spent this stage, so leaning on the rescue is cheap once and dear by the third.
 */
export function relight(run) {
  const cost = 8 + run.relights * 4;
  const had = run.burned.size;
  run.relights += 1;
  run.required = null;
  run.lastLen = 0;
  run.streak = 0;
  run.time = Math.max(0, run.time - cost);
  const back = [];
  for (const ch of 'etaoinshrdlucmfwypvbgkjqxz') {
    if (back.length >= 3) break;
    if (run.burned.has(ch)) { run.burned.delete(ch); back.push(ch); }
  }
  return { cost, back, had };
}

/** Is there any word at all the chain could still take? Asked after every light, and when the run ends. */
export function hasAnyWord(run) {
  const pool = run.required ? wordsStartingWith(run.required) : WORDS;
  return pool.some((word) => word.length >= run.stage.minLen
    && !run.used.has(word) && allUnburned(run, word));
}

/** Whether the run is over: the clock is out, too few letters survive, or nothing can be spelled again. */
export function isOver(run) {
  return run.time <= 0 || lettersLeft(run) < run.stage.minLen || !hasAnyWord(run);
}

/** Whether the stage is done. */
export function isCleared(run) {
  return run.chain.length >= run.stage.goal;
}

/** One to three stars, from the letters still unburned when the stage closed. */
export function stars(run) {
  const left = lettersLeft(run);
  if (left >= 14) return 3;
  if (left >= 8) return 2;
  return 1;
}

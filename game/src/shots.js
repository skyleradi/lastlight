// The staged states the screenshots are taken from. Each one plays the game the way a person would —
// the same rules, the same HUD, the same comet — and then freezes it, so a still is the game at that
// moment and not a mock-up of it. The chains are ordinary words that satisfy the chain rule exactly.
import * as hud from './hud.js';
import * as rules from './rules.js';
import { WORDS, wordsStartingWith } from './dictionary.js';

const COVER_CHAIN = ['but', 'type', 'end', 'did', 'dog'];
const REFUSED = 'dust';

/** Light a list of words through the game's own rules, stopping at the first one it refuses. */
function seed(api, words) {
  for (const word of words) {
    const result = api.lightWord(word);
    if (!result.ok) throw new Error(`staged chain broke at "${word}": ${result.message}`);
  }
}

/** The word a careful player would take: the one that spends the fewest unburned letters. */
function carefulWord(run) {
  const pool = run.required ? wordsStartingWith(run.required) : WORDS;
  let best = null;
  let bestBurn = Infinity;
  for (const word of pool) {
    if (word.length < run.stage.minLen || run.used.has(word) || !rules.allUnburned(run, word)) continue;
    const burn = new Set([...word].filter((ch) => ch !== word[word.length - 1])).size;
    if (burn < bestBurn) { bestBurn = burn; best = word; }
  }
  return best;
}

/** The word that burns the most of the alphabet without dead-ending the chain, for the spent stage. */
function hungryWord(run) {
  const pool = run.required ? wordsStartingWith(run.required) : WORDS;
  let best = null;
  let bestBurn = -1;
  for (const word of pool) {
    if (word.length < run.stage.minLen || run.used.has(word) || !rules.allUnburned(run, word)) continue;
    if (!wordsStartingWith(word[word.length - 1]).length) continue;
    const burn = new Set([...word].filter((ch) => ch !== word[word.length - 1])).size;
    if (burn > bestBurn) { bestBurn = burn; best = word; }
  }
  return best;
}

/** A word the run can take right now, left in the input box as the player's next move. */
function nextLegalWord(run) {
  const pool = run.required ? wordsStartingWith(run.required) : WORDS;
  for (const word of pool) {
    if (word.length < run.stage.minLen || run.used.has(word) || !rules.allUnburned(run, word)) continue;
    return word;
  }
  return '';
}

/** Close a stage the way a player does — one legal word at a time, through `lightWord`. */
function playStage(api, index) {
  api.beginStage(index, { quiet: true });
  for (let guard = 0; guard < 80; guard += 1) {
    if (api.phase !== 'play') return api.run;
    const word = carefulWord(api.run);
    if (!word) throw new Error(`stage ${index + 1} ran out of legal words while staging the run`);
    const result = api.lightWord(word);
    if (!result.ok) throw new Error(`staged run broke at "${word}": ${result.message}`);
  }
  throw new Error(`stage ${index + 1} never closed while staging the run`);
}

export function applyShot(api, name) {
  const base = name.split(':')[0];
  // Sheets sit on the right of the frame; slide the view so the comet keeps the left third.
  api.world.shiftView(base === 'rules' || base === 'clear' || base === 'over' ? 0.15 : 0);

  if (base === 'title') {
    // The first thing a player sees: the game, its twist and its controls on one screen.
    api.beginStage(0, { quiet: true });
    seed(api, ['but', 'type', 'end']);
    api.phase = 'title';
    hud.showTitle();
    return;
  }

  if (base === 'rules') {
    // Clear the first stage for real, so the stage grid shows a record the game actually wrote; then
    // open the card full width, at a size a judge can still read once the still is shrunk.
    api.beginStage(0, { quiet: true });
    seed(api, ['but', 'type', 'end', 'did', 'dog']);
    api.beginStage(2, { quiet: true });
    seed(api, ['free', 'even', 'night']);
    api.phase = 'rules';
    hud.showRules(2, { big: true });
    hud.caption('HOW TO PLAY · THE TWIST · THE CONTROLS', 'FIVE STAGES, EACH PAYING MORE — YOUR RECORD SITS UNDER EACH ONE');
    return;
  }

  if (base === 'cover' || base === 'play') {
    // An early round, three words in: the chain rule, the fuel and the next letter all on screen at
    // once, with room to read them when the judge sees this shrunk. The chain grows (but, type, even)
    // so the streak is a live multiplier and not the empty dash a first run shows.
    api.beginStage(0);
    seed(api, ['but', 'type', 'even']);
    api.typed = 'note';
    hud.renderRun(api.run, api.typed);
    const lastGain = api.run.chain[api.run.chain.length - 1].gain;
    hud.caption(`WORD LIT · +${lastGain} · ${rules.lettersLeft(api.run)} LETTERS LEFT`,
      `NEXT WORD OPENS WITH ${(api.run.required || 'ANY').toUpperCase()} · EVERY LETTER YOU SPELL IS ASH`);
    return;
  }

  if (base === 'relight') {
    // The twist's answer, and the rule no other entry in the field has: a word ends on a letter
    // nothing left can follow, so the comet relights instead of ending the run — three letters come
    // back out of the ash and the clock pays for the rescue. Played through the rules, so what the
    // frame shows is the game's own relight and its own price.
    api.beginStage(4);
    for (let guard = 0; guard < 60 && !api.run.relights && api.phase === 'play'; guard += 1) {
      const word = hungryWord(api.run);
      if (!word) break;
      const result = api.lightWord(word);
      if (!result.ok) break;
    }
    if (!api.run.relights) throw new Error('the relight stage never reached a dead letter');
    api.run.time = 14;
    api.typed = '';
    hud.renderRun(api.run, api.typed);
    hud.caption('A DEAD LETTER IS NOT THE END — THE COMET RELIGHTS',
      'THREE LETTERS COME BACK · THE CLOCK PAYS 8s, FOUR MORE FOR EACH RELIGHT AFTER IT');
    return;
  }

  if (base === 'reject') {
    api.beginStage(1);
    seed(api, ['but', 'type', 'end']);
    api.typed = REFUSED;
    hud.renderRun(api.run, api.typed);
    const refused = api.lightWord(REFUSED);
    if (refused.ok) throw new Error('the refusal stage stopped refusing');
    hud.setFeedback(`${REFUSED.toUpperCase()} — ${refused.message}`, 'bad');
    hud.caption('A REFUSAL SAYS EXACTLY WHICH LETTER IS ASH', 'NO PENALTY BEYOND THE SECONDS YOU SPENT');
    return;
  }

  if (base === 'late') {
    // The last stage: the alphabet nearly spent and the wind already at the glass — the moment the
    // twist bites. The words are played through the rules, each one the hungriest the chain allows,
    // so the fuel left on screen is fuel the game actually kept.
    api.beginStage(4, { quiet: true });
    for (let guard = 0; guard < 8 && api.run.chain.length < api.run.stage.goal - 1
      && rules.lettersLeft(api.run) > 5; guard += 1) {
      const hungry = hungryWord(api.run);
      if (!hungry) break;
      const result = api.lightWord(hungry);
      if (!result.ok) break;
    }
    api.typed = nextLegalWord(api.run);
    api.run.time = 11;
    hud.renderRun(api.run, api.typed);
    hud.caption(`STAGE 5/5 · ${rules.lettersLeft(api.run)} LETTERS LEFT`,
      'THE ALPHABET IS THE FUEL — NO LETTER EVER COMES BACK');
    return;
  }

  if (base === 'clear') {
    // The run's payoff: all five stages closed in one sitting, through the rules, so the sheet's
    // numbers are the ones a player would have earned.
    for (let i = 0; i < api.stages.length; i += 1) playStage(api, i);
    comet(api);
    hud.caption(`RUN COMPLETE · ${api.tally.score.toLocaleString('en-US')}`,
      `FIVE STAGES CLOSED · ${api.tally.stars} OF 15 STARS · ${api.tally.words} WORDS`);
    return;
  }

  if (base === 'over') {
    api.beginStage(3, { quiet: true });
    seed(api, ['that', 'text', 'took']);
    api.run.time = 0;
    api.phase = 'over';
    hud.showOver(api.run, 'THE SOLAR WIND OUTRAN YOU');
    hud.caption('THE RUN ENDS WHEN THE CLOCK OR THE ALPHABET DOES', 'SCORE, CHAIN AND LETTERS LEFT');
  }
}

function comet(api) {
  api.comet.flare(1.4);
}

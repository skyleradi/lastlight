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
    // Clear the first stage for real, so the stage grid shows a record the game actually wrote.
    api.beginStage(0, { quiet: true });
    seed(api, ['but', 'type', 'end', 'did', 'dog']);
    api.beginStage(2, { quiet: true });
    seed(api, ['free', 'even', 'night']);
    api.phase = 'rules';
    hud.showRules(2);
    hud.caption('HOW TO PLAY · THE TWIST · THE CONTROLS', 'FIVE STAGES, EACH PAYING MORE — YOUR RECORD SITS UNDER EACH ONE');
    return;
  }

  if (base === 'cover' || base === 'play') {
    // An early round, three words in: the chain rule, the fuel and the next letter all on screen at
    // once, with room to read them when the judge sees this shrunk.
    api.beginStage(0);
    seed(api, ['but', 'type', 'end']);
    api.typed = 'dog';
    hud.renderRun(api.run, api.typed);
    hud.caption('A ROUND IN PROGRESS · THE TAIL IS THE WORDS YOU LIT', 'NEXT WORD MUST OPEN WITH D · EVERY LETTER YOU USE TURNS TO ASH');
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
    // The last stage: five letters or more, a long streak, the alphabet nearly spent and the wind
    // already at the glass — the moment the twist bites.
    api.beginStage(4, { quiet: true });
    seed(api, ['avenue', 'excel', 'logos', 'shirt']);
    api.typed = 'tiger';
    api.run.time = 11;
    hud.renderRun(api.run, api.typed);
    hud.caption('STAGE 5 · LAST LIGHT · THE ALPHABET IS ALMOST SPENT', 'LONG WORDS BUY SECONDS — BUT NO LETTER EVER COMES BACK');
    return;
  }

  if (base === 'clear') {
    // The run's payoff: all five stages closed in one sitting, through the rules, so the sheet's
    // numbers are the ones a player would have earned.
    for (let i = 0; i < api.stages.length; i += 1) playStage(api, i);
    comet(api);
    hud.caption('A FULL RUN · FIVE STAGES CLOSED · THE NUMBER THAT COMPARES', 'STARS COME FROM LETTERS LEFT UNBURNED · ENTER STARTS A NEW RUN');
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

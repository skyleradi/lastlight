// The staged states the screenshots are taken from. Each one plays the game the way a person would —
// the same rules, the same HUD, the same comet — and then freezes it, so a still is the game at that
// moment and not a mock-up of it. The chains are ordinary words that satisfy the chain rule exactly.
import * as hud from './hud.js';

const COVER_CHAIN = ['but', 'type', 'end', 'did', 'dog'];
const CLEAR_CHAIN = ['but', 'type', 'end', 'did', 'dog', 'gas'];
const REFUSED = 'dust';

/** Light a list of words through the game's own rules, stopping at the first one it refuses. */
function seed(api, words) {
  for (const word of words) {
    const result = api.lightWord(word);
    if (!result.ok) throw new Error(`staged chain broke at "${word}": ${result.message}`);
  }
}

export function applyShot(api, name) {
  const base = name.split(':')[0];
  // Sheets sit on the right of the frame; slide the view so the comet keeps the left third.
  api.world.shiftView(base === 'rules' || base === 'clear' || base === 'over' ? 0.15 : 0);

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
    api.beginStage(1);
    seed(api, COVER_CHAIN);
    api.typed = 'gold';
    hud.renderRun(api.run, api.typed);
    hud.caption('A ROUND IN PROGRESS · THE TAIL IS THE WORDS YOU LIT', 'NEXT WORD MUST OPEN WITH G · LETTERS BURNED TOP RIGHT');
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
    // The last stage: five letters or more, a long streak, and a chain that has already spent the alphabet.
    api.beginStage(4, { quiet: true });
    seed(api, ['avenue', 'excel', 'logos']);
    api.typed = 'spirit';
    hud.renderRun(api.run, api.typed);
    hud.caption('STAGE 5 · LAST LIGHT · FIVE LETTERS OR MORE', 'LONG WORDS PAY MORE SECONDS — AND THE ALPHABET CANNOT REFILL');
    return;
  }

  if (base === 'clear') {
    api.beginStage(1);
    seed(api, CLEAR_CHAIN);
    comet(api);
    hud.caption('STAGE CLEARED · STARS COME FROM LETTERS LEFT UNBURNED', 'NEXT STAGE ASKS FOR LONGER WORDS');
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

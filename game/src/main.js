// The game's spine: it boots the scene, owns the run, turns keys into words, runs the clock and hands
// the screenshots their staged states. The rules live in rules.js, the pictures in scene.js and
// comet.js, the words on screen in hud.js — this file only keeps them in step.
import { createScene } from './scene.js';
import { createComet } from './comet.js';
import * as rules from './rules.js';
import * as hud from './hud.js';
import { STAGES, stageAt } from './stages.js';
import { WORDS, wordsStartingWith } from './dictionary.js';
import { attachInput } from './input.js';
import * as audio from './audio.js';
import * as store from './store.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('stage');
const world = createScene(canvas);
const comet = createComet(world.scene);

/** title | play | rules | cleared | over — the sheets are the game's own pause. */
let phase = 'title';
let stageIndex = 0;
let run = null;
let typed = '';
let frozen = false;
let elapsed = 0;
let lastFrame = performance.now();

/** The run so far: the five stages are one sitting, so their scores and stars add up to one total. */
let tally = { score: 0, stars: 0, words: 0, stages: [], relights: 0 };

/** Start a stage from scratch: a fresh alphabet, an empty tail, the clock set. */
function beginStage(index, { quiet = false } = {}) {
  stageIndex = Math.max(0, Math.min(STAGES.length - 1, index));
  if (stageIndex === 0) tally = { score: 0, stars: 0, words: 0, stages: [], relights: 0 };
  run = rules.createRun(stageAt(stageIndex));
  typed = '';
  world.setHue(run.stage.hue);
  comet.clearTail();
  hud.hideSheet();
  hud.hideTitle();
  hud.renderRun(run, typed);
  hud.setFeedback(quiet ? '' : 'LIGHT YOUR FIRST WORD — ANY LETTER WILL DO', '');
  phase = 'play';
}

/** Light a word through the rules: the one path the game, the screenshots and a test all take. */
function lightWord(word) {
  const bad = rules.refusal(run, word);
  if (bad) return { ok: false, message: bad.message, kind: 'bad' };

  const gain = rules.reward(run, word);
  const { burned, seconds } = rules.commit(run, word, gain);
  comet.addWord(word, gain);
  comet.flare(1);
  audio.light(word.length);

  let note = `${word.toUpperCase()} LIT · +${gain} · +${seconds}s · ${burned.length} LETTER${burned.length === 1 ? '' : 'S'} BURNED`;
  if (rules.isDeadEnd(run)) {
    const price = rules.relight(run);
    const back = price.back.map((ch) => ch.toUpperCase()).join(' ');
    note += ` · DEAD LETTER — ${back || 'NO'} LETTER${back && back.split(' ').length === 1 ? '' : 'S'} BACK FROM THE ASH, ${price.cost}s BURNED`;
    audio.burn();
  }
  typed = '';
  hud.renderRun(run, typed);
  hud.setFeedback(note, 'good');
  settle();
  return { ok: true, gain, message: note, kind: 'good' };
}

/** Close the stage or the run if the last word ended it. */
function settle() {
  if (rules.isCleared(run)) {
    const starCount = rules.stars(run);
    store.saveStage(run.stage.id, run.score, starCount);
    tally.score += run.score;
    tally.stars += starCount;
    tally.words += run.chain.length;
    tally.relights += run.relights;
    tally.stages.push({ id: run.stage.id, name: run.stage.name, score: run.score, stars: starCount });
    comet.flare(1.5);
    audio.clear();
    if (run.stage.id === STAGES.length) {
      store.saveRun(tally.score, tally.stars);
      phase = 'complete';
      hud.showRun(tally, run);
      return;
    }
    phase = 'cleared';
    hud.showCleared(run, starCount);
    return;
  }
  if (rules.isOver(run)) {
    phase = 'over';
    audio.dark();
    hud.showOver(run, run.time <= 0 ? 'THE SOLAR WIND OUTRAN YOU' : 'TOO FEW LETTERS LEFT TO LIGHT A WORD');
  }
}

/** Enter: light the typed word, or leave a sheet. */
function submit() {
  audio.arm();
  if (phase === 'play') {
    const word = typed.toLowerCase();
    if (!word) {
      hud.setFeedback('TYPE A WORD FIRST', 'bad');
      return;
    }
    const result = lightWord(word);
    if (!result.ok) {
      audio.refuse();
      hud.setFeedback(result.message, 'bad');
    }
    return;
  }
  if (phase === 'cleared') {
    const next = stageIndex + 1;
    beginStage(next);
    return;
  }
  if (phase === 'complete') {
    beginStage(0);
    return;
  }
  if (phase === 'over') {
    beginStage(stageIndex);
    return;
  }
  // The title screen: space or enter lights the first word of a fresh run.
  if (phase === 'title') {
    hud.hideTitle();
    beginStage(0);
    return;
  }
  // The how-to-play sheet: resume the run it covered, or start the first stage.
  if (run && !rules.isOver(run)) {
    phase = 'play';
    hud.hideSheet();
    hud.renderRun(run, typed);
    if (!run.chain.length) hud.setFeedback('LIGHT YOUR FIRST WORD — ANY LETTER WILL DO', '');
    return;
  }
  beginStage(stageIndex);
}

/** Type a letter. Above seven letters the word is simply not taken: the lexicon holds none longer. */
function typeLetter(letter) {
  if (phase !== 'play' || typed.length >= 7) return;
  audio.arm();
  typed += letter;
  hud.setTiles(typed, run);
}

function backspace() {
  if (phase !== 'play' || !typed) return;
  typed = typed.slice(0, -1);
  hud.setTiles(typed, run);
}

/**
 * The hint: a word the run can take right now, chosen so the chain survives it. Words whose last
 * letter has the fewest ways onward are passed over, and a longer word wins a tie, because the hint
 * should teach the twist — spend letters where the chain can still breathe — not just end a turn.
 */
function hintPick(run, fits) {
  let best = fits[0];
  let bestScore = -Infinity;
  for (const word of fits.slice(0, 500)) {
    const tail = word[word.length - 1];
    let onward = 0;
    for (const next of wordsStartingWith(tail)) {
      if (next.length >= run.stage.minLen && !run.used.has(next) && rules.allUnburned(run, next)) onward += 1;
    }
    // A word that dead-ends is only worth taking when nothing else is left.
    const score = Math.min(onward, 30) * 10 + word.length * 2;
    if (score > bestScore) { bestScore = score; best = word; }
  }
  return best;
}

/** H spends one of the three hints on a word the run can actually take right now. */
function useHint() {
  if (phase !== 'play') return;
  audio.arm();
  if (run.hints <= 0) {
    hud.setFeedback('NO HINTS LEFT — THE COMET KEEPS ITS OWN COUNSEL', 'bad');
    return;
  }
  const pool = run.required ? wordsStartingWith(run.required) : WORDS;
  const fits = pool.filter((word) => word.length >= run.stage.minLen
    && !run.used.has(word) && rules.allUnburned(run, word));
  if (!fits.length) {
    hud.setFeedback(`NO WORD LEFT THAT STARTS WITH ${(run.required ?? '').toUpperCase()}`, 'bad');
    return;
  }
  const pick = hintPick(run, fits);
  run.hints -= 1;
  typed = pick;
  audio.hint();
  hud.setTiles(typed, run);
  hud.setHints(run);
  hud.setFeedback(`HINT: ${pick.toUpperCase()} — PRESS ENTER`, 'hintline');
}

/** Esc: back to the rules sheet, clock stopped. */
function menu() {
  if (phase !== 'play') return;
  phase = 'rules';
  hud.showRules(stageIndex);
}

attachInput({
  onLetter: typeLetter,
  onBackspace: backspace,
  onSubmit: submit,
  onEscape: menu,
  onHint: useHint,
});

/** One animation frame: the clock, the sky, the draw. */
function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  elapsed += frozen ? 0 : dt;

  if (phase === 'play' && !frozen) {
    run.time -= dt;
    if (run.time <= 0) {
      run.time = 0;
      hud.setTimer(run);
      settle();
    } else {
      hud.setTimer(run);
    }
  }

  if (!frozen) {
    world.update(dt);
    comet.update(dt, elapsed, world.camera);
  }
  world.render();
  requestAnimationFrame(frame);
}

hud.initHud();
beginStage(0, { quiet: true });
phase = 'title';
hud.showTitle();

const api = {
  beginStage,
  lightWord,
  typeLetter,
  submit,
  useHint,
  freeze(value) { frozen = value; },
  render() { world.render(); },
  hud,
  world,
  comet,
  stages: STAGES,
  get run() { return run; },
  get tally() { return tally; },
  get phase() { return phase; },
  set phase(value) { phase = value; },
  get typed() { return typed; },
  set typed(value) { typed = value; },
};
window.__light = api;

const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) {
  frozen = true;
  document.body.classList.add('shot');
  applyShot(api, shot);
  // Let the plaques fly to their anchors and the flare fade before the still is taken.
  for (let i = 0; i < 24; i += 1) comet.update(0.06, i * 0.06, world.camera);
  world.render();
}

requestAnimationFrame(frame);

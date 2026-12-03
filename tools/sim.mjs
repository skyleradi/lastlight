// Does each stage have a winnable path? Plays every stage many times with a careful player who picks the
// word that spends the fewest new letters, and reports how often the stage is cleared and how tight it is.
import { WORDS, wordsStartingWith } from '/root/wordgame/ship/game/src/dictionary.js';
import * as rules from '/root/wordgame/ship/game/src/rules.js';
import { STAGES } from '/root/wordgame/ship/game/src/stages.js';

const rank = new Map(WORDS.map((w, i) => [w, i]));

function newBurns(run, word) {
  return new Set([...word].filter((c) => c !== word[word.length - 1] && !run.burned.has(c))).size;
}

function play(stage, noise = 0) {
  const run = rules.createRun(stage);
  let seconds = stage.seconds;
  for (let guard = 0; guard < 400; guard += 1) {
    if (!rules.hasAnyWord(run)) return { cleared: false, why: 'dead alphabet', spent: 26 - rules.lettersLeft(run) };
    const fits = (run.required ? wordsStartingWith(run.required) : WORDS)
      .filter((w) => w.length >= stage.minLen && !run.used.has(w) && rules.allUnburned(run, w));
    if (!fits.length) return { cleared: false, why: 'no fit', spent: 26 - rules.lettersLeft(run) };
    const scored = fits
      .map((w) => ({ w, burn: newBurns(run, w), rank: rank.get(w) }))
      .sort((a, b) => (a.burn - b.burn) || (a.rank - b.rank));
    const pick = scored[Math.floor(Math.random() * Math.min(scored.length, 1 + noise))].w;
    rules.commit(run, pick, rules.reward(run, pick));
    seconds -= 7;                       // a human word takes about this long
    if (seconds <= 0) return { cleared: false, why: 'clock', spent: 26 - rules.lettersLeft(run) };
    if (rules.isDeadEnd(run)) {
      const paid = rules.relight(run);
      seconds -= paid.cost;
      if (seconds <= 0) return { cleared: false, why: 'clock after relight', spent: 26 - rules.lettersLeft(run) };
    }
    if (rules.isCleared(run)) {
      return { cleared: true, spent: 26 - rules.lettersLeft(run), secondsLeft: Math.round(seconds) };
    }
  }
  return { cleared: false, why: 'guard', spent: 26 - rules.lettersLeft(run) };
}

for (const stage of STAGES) {
  for (const noise of [1, 6]) {
    let wins = 0;
    const spend = [];
    const secs = [];
    const tries = 400;
    for (let i = 0; i < tries; i += 1) {
      const r = play(stage, noise);
      if (r.cleared) { wins += 1; spend.push(r.spent); secs.push(r.secondsLeft); }
    }
    const avg = (a) => (a.length ? (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1) : '—');
    console.log(`stage ${stage.id} ${stage.name.padEnd(13)} goal ${stage.goal} min ${stage.minLen} | careful: ${(wins / tries * 100).toFixed(0)}% clear, letters spent ${avg(spend)}, time left ${avg(secs)}`);
  }
}

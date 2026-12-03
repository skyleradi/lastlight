// Sweep goal/minLen/clock for the two late stages, using the same careful player, to find settings where a
// careful player clears reliably and a careless one does not.
import { WORDS, wordsStartingWith } from '/root/wordgame/ship/game/src/dictionary.js';
import * as rules from '/root/wordgame/ship/game/src/rules.js';

const rank = new Map(WORDS.map((w, i) => [w, i]));
const newBurns = (run, w) => new Set([...w].filter((c) => c !== w[w.length - 1] && !run.burned.has(c))).size;

function play(stage, noise) {
  const run = rules.createRun(stage);
  let seconds = stage.seconds;
  for (let guard = 0; guard < 400; guard += 1) {
    const fits = (run.required ? wordsStartingWith(run.required) : WORDS)
      .filter((w) => w.length >= stage.minLen && !run.used.has(w) && rules.allUnburned(run, w));
    if (!fits.length) return { cleared: false, why: 'no fit', left: rules.lettersLeft(run) };
    const scored = fits.map((w) => ({ w, burn: newBurns(run, w), rank: rank.get(w) }))
      .sort((a, b) => (a.burn - b.burn) || (a.rank - b.rank));
    const pick = scored[Math.floor(Math.random() * Math.min(scored.length, 1 + noise))].w;
    rules.commit(run, pick, rules.reward(run, pick));
    seconds -= 8;
    if (rules.isDeadEnd(run)) { seconds -= rules.relight(run).cost; }
    if (seconds <= 0) return { cleared: false, why: 'clock', left: rules.lettersLeft(run) };
    if (rules.isCleared(run)) return { cleared: true, left: rules.lettersLeft(run), seconds: Math.round(seconds) };
  }
  return { cleared: false, why: 'guard', left: rules.lettersLeft(run) };
}

function rate(stage, noise, tries = 300) {
  let wins = 0; let left = [];
  for (let i = 0; i < tries; i += 1) { const r = play(stage, noise); if (r.cleared) { wins += 1; left.push(r.left); } }
  return `${(wins / tries * 100).toFixed(0)}%${left.length ? ` (left ${(left.reduce((a, b) => a + b, 0) / left.length).toFixed(1)})` : ''}`;
}

for (const [id, minLen, seconds, goals] of [[4, 4, 90, [4, 5, 6]], [5, 5, 100, [3, 4, 5]]]) {
  for (const goal of goals) {
    for (const bonus of [5, 6]) {
      const stage = { id, minLen, seconds, bonus, ceiling: 99, payout: 1, goal, name: 'sweep' };
      console.log(`stage${id} min${minLen} goal${goal} ${seconds}s bonus${bonus} | careful ${rate(stage, 0)} | sloppy ${rate(stage, 8)}`);
    }
  }
}

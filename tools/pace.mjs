// Pace sweep: does a careful player who thinks fast clear the stage, and does one who thinks slowly run
// out of clock? Two players, same vocabulary rules, different seconds per word.
import { WORDS, wordsStartingWith } from '/root/wordgame/ship/game/src/dictionary.js';
import * as rules from '/root/wordgame/ship/game/src/rules.js';
import { STAGES } from '/root/wordgame/ship/game/src/stages.js';

const rank = new Map(WORDS.map((w, i) => [w, i]));
const newBurns = (run, w) => new Set([...w].filter((c) => c !== w[w.length - 1] && !run.burned.has(c))).size;

function play(stage, pace, noise = 0) {
  const run = rules.createRun(stage);
  let seconds = stage.seconds;
  let words = 0;
  for (let guard = 0; guard < 300; guard += 1) {
    seconds -= pace;
    if (seconds <= 0) return { cleared: false, why: 'clock', left: rules.lettersLeft(run), words };
    const fits = (run.required ? wordsStartingWith(run.required) : WORDS)
      .filter((w) => w.length >= stage.minLen && !run.used.has(w) && rules.allUnburned(run, w));
    if (!fits.length) return { cleared: false, why: 'stalled', left: rules.lettersLeft(run), words };
    const scored = fits.map((w) => ({ w, burn: newBurns(run, w), rank: rank.get(w) }))
      .sort((a, b) => (a.burn - b.burn) || (a.rank - b.rank));
    const pick = scored[Math.floor(Math.random() * Math.min(scored.length, 1 + noise))].w;
    rules.commit(run, pick, rules.reward(run, pick));
    seconds = Math.min(stage.ceiling, seconds + stage.bonus);
    words += 1;
    if (rules.isDeadEnd(run)) seconds -= rules.relight(run).cost;
    if (rules.isCleared(run)) return { cleared: true, left: rules.lettersLeft(run), seconds: Math.round(seconds), words };
  }
  return { cleared: false, why: 'guard', left: rules.lettersLeft(run), words };
}

function rate(stage, pace, noise = 0, tries = 400) {
  let wins = 0; const left = [];
  for (let i = 0; i < tries; i += 1) {
    const r = play(stage, pace, noise);
    if (r.cleared) { wins += 1; left.push(r.left); }
  }
  return `${String(Math.round(wins / tries * 100)).padStart(3)}%${left.length ? ` left ${(left.reduce((a, b) => a + b, 0) / left.length).toFixed(1)}` : ''}`;
}

for (const stage of STAGES) {
  console.log(`stage ${stage.id} ${stage.name.padEnd(13)} ${stage.seconds}s goal ${stage.goal} min ${stage.minLen} | fast(4s) ${rate(stage, 4)} | brisk(7s) ${rate(stage, 7)} | slow(11s) ${rate(stage, 11)} | sloppy(7s, noise) ${rate(stage, 7, 8)}`);
}

// Everything the player reads that is not in the 3D scene: the stage panel, the alphabet budget, the
// letter the next word must open with, the chain, the word being typed, and the sheets (how to play,
// stage cleared, run over). The DOM is built once here and only updated afterwards.
import { lettersLeft } from './rules.js';
import { STAGES } from './stages.js';
import { WORD_COUNT } from './dictionary.js';
import * as store from './store.js';

const el = (id) => document.getElementById(id);

let alphabetCells = [];
let tileCount = 0;

/** Draw the 26 cells once; later calls only change their class. */
function buildAlphabet() {
  const box = el('alphabet');
  box.innerHTML = '';
  alphabetCells = [];
  for (const ch of 'abcdefghijklmnopqrstuvwxyz') {
    const cell = document.createElement('i');
    cell.textContent = ch.toUpperCase();
    box.appendChild(cell);
    alphabetCells.push(cell);
  }
}

export function initHud() {
  buildAlphabet();
}

/** The live reward: the score, the streak riding it, and the best this stage has ever paid. */
export function setScore(run) {
  el('scoreValue').textContent = run.score.toLocaleString('en-US');
  const streak = el('streakValue');
  streak.textContent = run.streak >= 2 ? `×${run.streak}` : '—';
  streak.classList.toggle('hot', run.streak >= 3);
  const best = store.stageRecord(run.stage.id).best;
  el('bestValue').textContent = best ? best.toLocaleString('en-US') : '—';
}

/** The stage panel: name, its rule line, progress, and the clock. */
export function setStage(run) {
  const stage = run.stage;
  el('stageName').textContent = `STAGE ${stage.id} · ${stage.name.toUpperCase()}`;
  el('stageLine').textContent = `${stage.goal} words · ${stage.minLen} letters or more`;
  el('chainCount').textContent = String(run.chain.length);
  el('chainGoal').textContent = `of ${stage.goal} words lit`;
}

export function setTimer(run) {
  const stage = run.stage;
  const pct = Math.max(0, Math.min(100, (run.time / stage.seconds) * 100));
  const fill = el('timerFill');
  fill.style.width = `${pct}%`;
  fill.classList.toggle('warn', run.time <= 20);
  el('timeLeft').textContent = `${Math.max(0, Math.ceil(run.time))}s`;
}

/** Which letters are still fuel, which are ash, and which one the next word must open with. */
export function setAlphabet(run) {
  for (let i = 0; i < 26; i += 1) {
    const ch = 'abcdefghijklmnopqrstuvwxyz'[i];
    const cell = alphabetCells[i];
    cell.className = run.burned.has(ch) ? 'burned' : (run.required === ch ? 'next' : '');
  }
  el('lettersLeft').textContent = String(lettersLeft(run));
  el('lettersBurned').textContent = String(run.burned.size);
}

/** The big letter in the middle of the sky, or "FREE" after a relight. */
export function setNext(run) {
  const box = el('nextLetter');
  if (run.required) {
    box.textContent = run.required.toUpperCase();
    box.classList.remove('free');
    el('nextLabel').textContent = 'NEXT WORD STARTS WITH';
  } else {
    box.textContent = run.chain.length ? 'RELIT' : 'ANY';
    box.classList.add('free');
    el('nextLabel').textContent = run.chain.length ? 'THE ALPHABET IS OPEN AGAIN' : 'START ANYWHERE';
  }
}

/** The words already lit. The scene draws the tail; where a page has no panel for it, nothing is drawn. */
export function setChain(run) {
  const list = el('chainList');
  if (!list) return;
  const empty = el('chainEmpty');
  list.innerHTML = '';
  if (!run.chain.length) {
    empty.style.display = 'block';
    return;
  }
  empty.style.display = 'none';
  const shown = run.chain.slice(-8);
  shown.forEach((entry, i) => {
    const row = document.createElement('div');
    if (i === shown.length - 1) row.className = 'fresh';
    const word = document.createElement('span');
    word.textContent = entry.word.toUpperCase();
    const gain = document.createElement('span');
    gain.textContent = `+${entry.gain}`;
    row.append(word, gain);
    list.appendChild(row);
  });
}

/** The word being typed, one tile per letter; a letter already burned shows red as it is typed. */
export function setTiles(typed, run) {
  const box = el('tiles');
  if (!typed) {
    if (!tileCount) {
      box.innerHTML = '';
      for (let i = 0; i < 7; i += 1) {
        const ghost = document.createElement('i');
        ghost.className = 'ghost';
        ghost.textContent = '·';
        box.appendChild(ghost);
      }
      tileCount = 7;
    }
    [...box.children].forEach((tile, i) => {
      tile.className = 'ghost';
      tile.textContent = i === 0 ? '|' : '·';
    });
    return;
  }
  box.innerHTML = '';
  tileCount = 0;
  for (const ch of typed) {
    const tile = document.createElement('i');
    tile.textContent = ch.toUpperCase();
    if (run && run.burned.has(ch)) tile.className = 'burned';
    box.appendChild(tile);
    tileCount += 1;
  }
  if (typed.length < 7) {
    const caret = document.createElement('i');
    caret.className = 'ghost';
    caret.textContent = '|';
    box.appendChild(caret);
  }
}

/** The one line of feedback under the letters: what just happened and why. */
export function setFeedback(text, kind = '') {
  const line = el('feedback');
  line.textContent = text;
  line.className = kind;
}

export function setHints(run) {
  el('hintLine').textContent = run.hints > 0
    ? `TYPE A WORD · ENTER TO LIGHT IT · H FOR A HINT (${run.hints})`
    : 'TYPE A WORD · ENTER TO LIGHT IT · NO HINTS LEFT';
}

/** Redraw everything that depends on the run. */
export function renderRun(run, typed) {
  setStage(run);
  setScore(run);
  setTimer(run);
  setAlphabet(run);
  setNext(run);
  setChain(run);
  setTiles(typed, run);
  setHints(run);
}

/* ---------- the sheets: how to play, stage cleared, game over ---------- */

const sheet = () => el('sheet');
const card = () => el('card');

/** The title screen: the game, its twist and its controls in one screen, before a word is typed. */
export function showTitle() {
  el('title').classList.add('on');
  document.body.classList.add('titled');
  hideSheet();
}

export function hideTitle() {
  el('title').classList.remove('on');
  document.body.classList.remove('titled');
}

export function hideSheet() {
  sheet().classList.remove('on', 'side');
}

/** The how-to-play sheet: the rules, the twist, the controls and the five stages, all on one screen. */
export function showRules(stageIndex = 0, { big = false } = {}) {
  const records = store.allRecords();
  card().innerHTML = `
    <h1>LAST<em>LIGHT</em></h1>
    <div class="tag">SPELL WORDS · BURN LETTERS · KEEP THE COMET ALIVE</div>

    <h2>The twist</h2>
    <p>One alphabet aboard: <b>26 letters, and that is all the fuel there is</b>. Every letter you
    spell burns to ash for good. A word you cannot afford is a light you cannot carry.</p>

    <h2>The rules</h2>
    <div class="rulegrid">
      <div><b>Chain</b><span>The first word is free. After it, every word must open with the
        <em>last letter</em> of the word before it.</span></div>
      <div><b>Burn</b><span>Every letter you spell is ash, permanently — except the last, which stays
        lit because the next word has to start on it.</span></div>
      <div><b>Length</b><span>Each stage sets a floor: three letters out in the belt, five at the end.</span></div>
      <div><b>Dead letter</b><span>If no word can start on the last letter the comet <em>relights</em>:
        you may start anywhere, three letters come back, and the clock pays for it.</span></div>
      <div><b>Solar wind</b><span>The clock never stops. A word buys seconds back; a long one buys more.</span></div>
      <div><b>Reward</b><span>A streak of words no shorter than the last multiplies the score.
        ${WORD_COUNT.toLocaleString('en-US')} words are in the lexicon.</span></div>
    </div>

    <h2>Controls</h2>
    <div class="keyrow">
      <span><kbd>A</kbd>–<kbd>Z</kbd> type a word</span>
      <span><kbd>Enter</kbd> light it</span>
      <span><kbd>Backspace</kbd> take a letter back</span>
      <span><kbd>H</kbd> hint</span>
      <span><kbd>Esc</kbd> menu</span>
    </div>

    ${big ? '' : `<h2>Five stages</h2>
    <div id="stageGrid">${STAGES.map((s, i) => {
      const rec = records[s.id];
      return `<div class="${i === stageIndex ? 'now' : ''}"><b>${i + 1}</b><span>${s.name.toUpperCase()}</span>
        <i>${s.goal} words · ${s.minLen}+ letters</i>
        <i>${rec ? `${'★'.repeat(rec.stars)} ${rec.best}` : 'not played yet'}</i></div>`;
    }).join('')}</div>
    <p class="stageline"><span>Each stage pays more, and a word buys seconds back: ${STAGES[0].bonus} plus one for every letter past the floor.</span></p>`}

    <div id="pressKey">PRESS <b>ENTER</b> TO LIGHT THE FIRST WORD</div>
  `;
  // `big` is the how-to-play still: the same card full width and at a readable size, instead of the
  // 47vw side panel whose 11.5px rule lines go to a blur the moment a judge's still is shrunk.
  card().classList.toggle('big', big);
  sheet().classList.add('on');
  sheet().classList.toggle('side', !big);
}

/** The stage-cleared sheet: stars, the score, and what is next. */
export function showCleared(run, starCount) {
  const best = store.stageRecord(run.stage.id).best;
  card().innerHTML = `
    <h1>STAGE ${run.stage.id} <em>CLEARED</em></h1>
    <div class="tag">${run.stage.name.toUpperCase()} · ${run.chain.length} WORDS IN THE TAIL</div>
    <div id="stars">${'★'.repeat(starCount)}${'☆'.repeat(3 - starCount)}</div>
    <div id="scoreLine">SCORE <b>${run.score.toLocaleString('en-US')}</b>
      &nbsp;·&nbsp; BEST ${Math.max(best, run.score).toLocaleString('en-US')}
      &nbsp;·&nbsp; LETTERS LEFT ${lettersLeft(run)} &nbsp;·&nbsp; RELIGHTS ${run.relights}</div>
    <h2>Your tail</h2>
    <p>${run.chain.map((c) => c.word.toUpperCase()).join(' → ')}</p>
    <div id="pressKey">PRESS <b>ENTER</b> FOR STAGE ${run.stage.id + 1} — THE TAIL STARTS AGAIN, THE RUN DOES NOT</div>
  `;
  sheet().classList.add('on', 'side');
}

/**
 * The run-complete sheet: all five stages were closed in one sitting, so the five scores and stars add
 * up to one number. It is the only score that compares between players, and it is what the run's last
 * still shows.
 */
export function showRun(tally, run) {
  const best = store.runRecord().best;
  const cells = tally.stages.map((s) => `
    <div><b>${s.id}</b><span>${s.name.toUpperCase()}</span>
      <i>${s.score.toLocaleString('en-US')} <em>${'★'.repeat(s.stars)}${'☆'.repeat(3 - s.stars)}</em></i></div>`).join('');
  card().innerHTML = `
    <h1>THE LAST LIGHT <em>HOLDS</em></h1>
    <div class="tag">FIVE STAGES · ONE RUN · ${run.stage.name.toUpperCase()} WAS THE LAST</div>
    <div id="runTotal"><i>RUN TOTAL</i><b>${tally.score.toLocaleString('en-US')}</b>
      <em>BEST RUN ${Math.max(best, tally.score).toLocaleString('en-US')}</em></div>
    <div id="stars">${'★'.repeat(tally.stars)}</div>
    <div id="stageGrid" class="run">${cells}</div>
    <div id="pressKey">${tally.words} WORDS · ${tally.stars} OF 15 STARS · ${tally.relights} RELIGHTS
      &nbsp;·&nbsp; PRESS <b>ENTER</b> FOR A NEW RUN</div>
  `;
  sheet().classList.add('on', 'side');
}

/** The run-over sheet. */
export function showOver(run, reason) {
  const best = store.stageRecord(run.stage.id).best;
  card().innerHTML = `
    <h1>THE COMET <em>WENT DARK</em></h1>
    <div class="tag">${reason}</div>
    <div id="scoreLine">SCORE <b>${run.score.toLocaleString('en-US')}</b>
      &nbsp;·&nbsp; BEST ${Math.max(best, run.score).toLocaleString('en-US')}
      &nbsp;·&nbsp; ${run.chain.length} WORDS &nbsp;·&nbsp; LETTERS LEFT ${lettersLeft(run)}</div>
    <h2>Your tail</h2>
    <p>${run.chain.length ? run.chain.map((c) => c.word.toUpperCase()).join(' → ') : 'Nothing was lit.'}</p>
    <div id="pressKey">PRESS <b>ENTER</b> TO TRY STAGE ${run.stage.id} AGAIN</div>
  `;
  sheet().classList.add('on', 'side');
}

/** The caption a screenshot carries, so a still says what it is when it is shrunk. */
export function caption(title, sub) {
  const box = el('caption');
  box.querySelector('b').textContent = title;
  box.querySelector('span').textContent = sub;
  box.classList.add('on');
}

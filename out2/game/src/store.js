// What the run remembers between visits: the best score and the stars of each stage, in localStorage.
// A browser that refuses storage simply plays without a record.
const KEY = 'lastlight.v1';

function read() {
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function write(data) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* private mode: the run still plays, it just forgets */
  }
}

/** { best, stars } for a stage id, or nothing yet. */
export function stageRecord(id) {
  return read()[id] ?? { best: 0, stars: 0 };
}

/** Keep the better of what was just played and what was stored. */
export function saveStage(id, score, starCount) {
  const data = read();
  const previous = data[id] ?? { best: 0, stars: 0 };
  data[id] = { best: Math.max(previous.best, score), stars: Math.max(previous.stars, starCount) };
  write(data);
}

/** Every stage's record, for the how-to-play panel. */
export function allRecords() {
  return read();
}

/** The best completed run: all five stages in one sitting, which is the score that actually compares. */
export function runRecord() {
  const stored = read().run;
  return stored && Number.isFinite(stored.best) ? stored : { best: 0, stars: 0 };
}

/** Keep the best run when a run finishes all five stages. */
export function saveRun(score, starCount) {
  const data = read();
  const previous = data.run ?? { best: 0, stars: 0 };
  data.run = { best: Math.max(previous.best, score), stars: Math.max(previous.stars, starCount) };
  write(data);
}

// The five stages of one run: each asks for a longer chain, and from the third on, longer words, so the
// alphabet you spend has to be spent more carefully. `hue` tints the nebula, `payout` scales the score
// and `bonus` is how many seconds a lit word buys back against a clock that never stops.
export const STAGES = [
  {
    id: 1,
    name: 'First Light',
    line: 'The comet wakes with the whole alphabet aboard.',
    goal: 5,
    minLen: 3,
    seconds: 40,
    bonus: 3,
    ceiling: 99,
    payout: 1,
    hue: 0x6ee7ff,
  },
  {
    id: 2,
    name: 'Ashen Belt',
    line: 'Dust thickens the tail: keep the chain moving.',
    goal: 6,
    minLen: 3,
    seconds: 40,
    bonus: 3,
    ceiling: 99,
    payout: 1.1,
    hue: 0xffb057,
  },
  {
    id: 3,
    name: 'Quiet Sun',
    line: 'Nothing shorter than four letters will catch light here.',
    goal: 5,
    minLen: 4,
    seconds: 42,
    bonus: 3,
    ceiling: 99,
    payout: 1.25,
    hue: 0xff7ad9,
  },
  {
    id: 4,
    name: 'Halo of Kites',
    line: 'Six words, four letters each, and the wind is against you.',
    goal: 6,
    minLen: 4,
    seconds: 42,
    bonus: 3,
    ceiling: 99,
    payout: 1.4,
    hue: 0x9dff8b,
  },
  {
    id: 5,
    name: 'Last Light',
    line: 'Five letters or more, every word, with what is left.',
    goal: 5,
    minLen: 5,
    seconds: 46,
    bonus: 3,
    ceiling: 99,
    payout: 1.6,
    hue: 0xff6b6b,
  },
];

/** The stage a run starts on, 1-based, clamped to the five the game ships. */
export function stageAt(index) {
  return STAGES[Math.max(0, Math.min(STAGES.length - 1, index))];
}

// Pure game rules. No React, no storage: every function takes state and returns new state.
//
// Each tile holds its own letter. `confirmed` is the list of numbers whose letter is proven.
// Auto-fill is only a write behaviour: with it on, a letter written for a number goes to every
// tile with that number; with it off, the player fills each tile by hand.
import type { Clue, Puzzle } from "./puzzle.ts";

export const MESSAGE_ROW = "msg";

export type Tile = { key: string; row: string; index: number; n: number };

export type Progress = {
  /** Letter typed (or revealed) on each tile, keyed by tileKey. */
  entries: Record<string, string>;
  /** Numbers whose letter is confirmed. A filled tile with a confirmed number is locked and correct. */
  confirmed: number[];
  elapsed: number;
  hints: number;
  wrong: number;
};

export type Completion = { time: number; coins: number; hints: number; wrong: number };

export const emptyProgress: Progress = { entries: {}, confirmed: [], elapsed: 0, hints: 0, wrong: 0 };

export const HINT_COST = { tile: 5, letter: 15, clue: 40 } as const;
export type HintKind = keyof typeof HINT_COST;

export const tileKey = (row: string, index: number) => `${row}:${index}`;

export const rowNumbers = (puzzle: Puzzle, row: string): number[] =>
  row === MESSAGE_ROW ? puzzle.encodedMessage.flat() : (puzzle.clues.find((c) => c.id === row)?.encodedAnswer ?? []);

/** Every tile in the puzzle: clue rows first, then the hidden message. */
export function allTiles(puzzle: Puzzle): Tile[] {
  const rows = [...puzzle.clues.map((c) => c.id), MESSAGE_ROW];
  return rows.flatMap((row) => rowNumbers(puzzle, row).map((n, index) => ({ key: tileKey(row, index), row, index, n })));
}

export const isConfirmed = (p: Progress, n: number) => p.confirmed.includes(n);

export const letterAt = (p: Progress, row: string, index: number): string | undefined => p.entries[tileKey(row, index)];

export const isClueSolved = (p: Progress, clue: Clue) =>
  clue.encodedAnswer.every((n, i) => isConfirmed(p, n) && letterAt(p, clue.id, i) !== undefined);

/** Done when every hidden-message tile shows its correct letter. */
export const isComplete = (puzzle: Puzzle, p: Progress) =>
  rowNumbers(puzzle, MESSAGE_ROW).every((n, i) => letterAt(p, MESSAGE_ROW, i) === puzzle.solution[n]);

/** Share of hidden-message tiles that are filled and confirmed, 0..1. */
export function messageProgress(puzzle: Puzzle, p: Progress): number {
  const numbers = rowNumbers(puzzle, MESSAGE_ROW);
  return numbers.filter((n, i) => isConfirmed(p, n) && letterAt(p, MESSAGE_ROW, i) !== undefined).length / numbers.length;
}

/**
 * Confirm numbers. Tiles chosen by `fill` get the letter; other tiles with those numbers keep
 * a correct entry and lose a wrong one, so a confirmed number never shows a wrong letter.
 */
function confirm(puzzle: Puzzle, p: Progress, numbers: number[], fill: (tile: Tile) => boolean): Progress {
  const entries = { ...p.entries };
  for (const tile of allTiles(puzzle)) {
    if (!numbers.includes(tile.n)) continue;
    if (fill(tile)) entries[tile.key] = puzzle.solution[tile.n];
    else if (entries[tile.key] !== puzzle.solution[tile.n]) delete entries[tile.key];
  }
  return { ...p, entries, confirmed: [...new Set([...p.confirmed, ...numbers])] };
}

/** Turning auto-fill on: spread every confirmed letter to all of its tiles. */
export const applyAutoFill = (puzzle: Puzzle, p: Progress): Progress => confirm(puzzle, p, p.confirmed, () => true);

export type GuessResult = { progress: Progress; error?: string };

/** Type a letter on a tile. Rejects anything that contradicts a confirmed mapping. */
export function setGuess(
  puzzle: Puzzle,
  p: Progress,
  row: string,
  index: number,
  rawLetter: string,
  autoFill: boolean,
): GuessResult {
  const letter = rawLetter.toUpperCase();
  const n = rowNumbers(puzzle, row)[index];
  const key = tileKey(row, index);
  if (!/^[A-Z]$/.test(letter) || n === undefined) return { progress: p, error: "Type a letter A–Z." };

  if (isConfirmed(p, n)) {
    const known = puzzle.solution[n];
    if (p.entries[key]) return { progress: p, error: `Number ${n} is already confirmed as ${known}.` };
    if (letter !== known) return { progress: p, error: `Number ${n} is ${known} — that is already confirmed.` };
    return { progress: { ...p, entries: { ...p.entries, [key]: letter } } };
  }
  const owner = p.confirmed.find((m) => puzzle.solution[m] === letter);
  if (owner !== undefined) return { progress: p, error: `${letter} is already confirmed as number ${owner}.` };
  if (!autoFill) return { progress: { ...p, entries: { ...p.entries, [key]: letter } } };

  // Auto-fill: the guess goes on every tile with this number, and since a letter can belong to
  // only one number it is removed from any other number's guess.
  const entries = { ...p.entries };
  for (const tile of allTiles(puzzle)) {
    if (tile.n === n) entries[tile.key] = letter;
    else if (entries[tile.key] === letter && !isConfirmed(p, tile.n)) delete entries[tile.key];
  }
  return { progress: { ...p, entries } };
}

/** Erase a guess. Confirmed letters are locked and stay. */
export function clearGuess(puzzle: Puzzle, p: Progress, row: string, index: number, autoFill: boolean): Progress {
  const n = rowNumbers(puzzle, row)[index];
  if (n === undefined || isConfirmed(p, n)) return p;
  const entries = { ...p.entries };
  for (const tile of allTiles(puzzle)) {
    if (tile.n === n && (autoFill || tile.key === tileKey(row, index))) delete entries[tile.key];
  }
  return { ...p, entries };
}

export type CheckResult = "correct" | "wrong" | "incomplete";

/** Validate a clue. Correct confirms its numbers; wrong reveals nothing. */
export function checkClue(
  puzzle: Puzzle,
  p: Progress,
  clueId: string,
  autoFill: boolean,
): { progress: Progress; result: CheckResult } {
  const clue = puzzle.clues.find((c) => c.id === clueId);
  if (!clue) return { progress: p, result: "incomplete" };
  const entered = clue.encodedAnswer.map((_, i) => letterAt(p, clue.id, i));
  if (entered.some((l) => l === undefined)) return { progress: p, result: "incomplete" };
  if (entered.join("") !== clue.answer) return { progress: { ...p, wrong: p.wrong + 1 }, result: "wrong" };
  return { progress: confirm(puzzle, p, clue.encodedAnswer, (t) => autoFill || t.row === clue.id), result: "correct" };
}

/** The unconfirmed number that would fill the most tiles; hidden-message numbers win ties. */
export function bestHintNumber(puzzle: Puzzle, p: Progress): number | undefined {
  const message = rowNumbers(puzzle, MESSAGE_ROW);
  const all = [...message, ...message, ...puzzle.clues.flatMap((c) => c.encodedAnswer)];
  const count = new Map<number, number>();
  for (const n of all) if (!isConfirmed(p, n)) count.set(n, (count.get(n) ?? 0) + 1);
  return [...count].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0];
}

/** Hint: confirm the number on one tile and fill that tile (every matching tile with auto-fill). */
export function revealTile(puzzle: Puzzle, p: Progress, row: string, index: number, autoFill: boolean): Progress {
  const n = rowNumbers(puzzle, row)[index];
  if (n === undefined) return p;
  const next = confirm(puzzle, p, [n], (t) => autoFill || (t.row === row && t.index === index));
  return { ...next, hints: p.hints + 1 };
}

export const revealClue = (puzzle: Puzzle, p: Progress, clue: Clue, autoFill: boolean): Progress => ({
  ...confirm(puzzle, p, clue.encodedAnswer, (t) => autoFill || t.row === clue.id),
  hints: p.hints + 1,
});

/** Coins for finishing: more for later levels, fewer for wrong checks and hints, bonus for speed and daily streak. */
export function reward(level: number, p: Progress, dailyStreak = 0): number {
  const base = Math.max(10, 40 + Math.min(level, 60) - p.wrong * 5 - p.hints * 5);
  return base + (p.elapsed < 120 ? 20 : 0) + Math.min(dailyStreak, 7) * 10;
}

export function achievements(completed: Record<string, Completion>, levelCount: number, streak: number) {
  const runs = Object.values(completed);
  const levelsDone = Object.keys(completed).filter((id) => id.startsWith("level-")).length;
  return [
    { name: "First Light", detail: "Solve your first puzzle", done: runs.length >= 1 },
    { name: "Getting Warm", detail: "Solve 10 levels", done: levelsDone >= 10 },
    { name: "Centurion", detail: "Solve 100 levels", done: levelsDone >= 100 },
    { name: "Master Decoder", detail: `Solve all ${levelCount} levels`, done: levelsDone >= levelCount },
    { name: "Pure Logic", detail: "Finish with no hints or wrong checks", done: runs.some((r) => !r.hints && !r.wrong) },
    { name: "Quick Wit", detail: "Finish in under 90 seconds", done: runs.some((r) => r.time < 90) },
    { name: "On a Roll", detail: "Reach a 3-day daily streak", done: streak >= 3 },
  ];
}

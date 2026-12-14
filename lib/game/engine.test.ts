// Run: node --test lib/game/
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  applyAutoFill,
  bestHintNumber,
  checkClue,
  clearGuess,
  emptyProgress,
  isClueSolved,
  isComplete,
  letterAt,
  MESSAGE_ROW,
  revealClue,
  revealTile,
  rowNumbers,
  setGuess,
  type Progress,
} from "./engine.ts";
import { buildPuzzle, validatePuzzle, type Clue } from "./puzzle.ts";
import { getPuzzle, LEVEL_COUNT, levelId } from "./puzzles.ts";

const puzzle = buildPuzzle({
  id: "test",
  level: 1,
  message: "TIME FLIES",
  clues: [
    ["citrus", "LIME"],
    ["quick", "FAST"],
    ["pest", "FLEA"],
  ],
});
const num = (letter: string) => Number(Object.entries(puzzle.solution).find(([, l]) => l === letter)?.[0]);
const [lime, fast, flea] = puzzle.clues;
const AUTO = true;
const MANUAL = false;

/** Type a word into a row starting at its first tile. */
function typeWord(p: Progress, row: string, word: string, autoFill: boolean): Progress {
  return [...word].reduce((acc, letter, i) => setGuess(puzzle, acc, row, i, letter, autoFill).progress, p);
}
const solve = (p: Progress, clue: Clue, autoFill: boolean) =>
  checkClue(puzzle, typeWord(p, clue.id, clue.answer, autoFill), clue.id, autoFill).progress;
const shown = (p: Progress, row: string) => rowNumbers(puzzle, row).map((_, i) => letterAt(p, row, i) ?? "_").join("");

test("one global mapping: repeated letters share a number everywhere", () => {
  const message = rowNumbers(puzzle, MESSAGE_ROW);
  assert.equal(message.filter((n) => n === num("I")).length, 2); // same number twice in the message
  assert.ok(lime.encodedAnswer.includes(num("L")) && flea.encodedAnswer.includes(num("L"))); // and across clues
  assert.equal(new Set(Object.values(puzzle.solution)).size, Object.keys(puzzle.solution).length);
});

test("auto-fill on: solving a clue reveals its letters in other clues and the hidden message", () => {
  const typed = typeWord(emptyProgress, lime.id, "LIME", AUTO);
  assert.equal(shown(typed, MESSAGE_ROW), "_IME_LIE_"); // guesses already spread to matching numbers
  const p = checkClue(puzzle, typed, lime.id, AUTO).progress;
  assert.ok(isClueSolved(p, lime));
  assert.equal(shown(p, flea.id), "_LE_");
  assert.equal(shown(p, MESSAGE_ROW), "_IME_LIE_");
});

test("auto-fill off: nothing spreads, every other tile is filled by hand", () => {
  const typed = typeWord(emptyProgress, lime.id, "LIME", MANUAL);
  assert.equal(shown(typed, MESSAGE_ROW), "_________");
  let p = checkClue(puzzle, typed, lime.id, MANUAL).progress;
  assert.ok(isClueSolved(p, lime));
  assert.equal(shown(p, MESSAGE_ROW), "_________"); // mapping is confirmed, tiles stay empty
  assert.equal(shown(p, flea.id), "____");

  // The confirmed mapping still applies: a wrong letter is refused, the right one locks in.
  const iTile = rowNumbers(puzzle, MESSAGE_ROW).indexOf(num("I"));
  assert.match(setGuess(puzzle, p, MESSAGE_ROW, iTile, "Z", MANUAL).error ?? "", /is I/);
  p = setGuess(puzzle, p, MESSAGE_ROW, iTile, "I", MANUAL).progress;
  assert.equal(shown(p, MESSAGE_ROW), "_I_______"); // only that one tile, not the second I
  assert.equal(clearGuess(puzzle, p, MESSAGE_ROW, iTile, MANUAL), p); // locked once correct

  // Switching auto-fill on afterwards spreads everything already confirmed.
  assert.equal(shown(applyAutoFill(puzzle, p), MESSAGE_ROW), "_IME_LIE_");
});

test("auto-fill off: the puzzle completes once the message is typed in by hand", () => {
  let p = solve(solve(emptyProgress, lime, MANUAL), fast, MANUAL);
  assert.equal(isComplete(puzzle, p), false); // all letters known, message still empty
  p = typeWord(p, MESSAGE_ROW, "TIMEFLIES", MANUAL);
  assert.equal(isComplete(puzzle, p), true);
  assert.equal(isClueSolved(p, flea), false); // FLEA was never filled in, and never needed
});

test("a wrong answer reveals nothing and is counted", () => {
  for (const mode of [AUTO, MANUAL]) {
    const { progress, result } = checkClue(puzzle, typeWord(emptyProgress, lime.id, "LIMB", mode), lime.id, mode);
    assert.equal(result, "wrong");
    assert.deepEqual(progress.confirmed, []);
    assert.equal(progress.wrong, 1);
    assert.equal(checkClue(puzzle, emptyProgress, lime.id, mode).result, "incomplete");
  }
});

test("conflicting and locked assignments are rejected", () => {
  for (const mode of [AUTO, MANUAL]) {
    const p = solve(emptyProgress, lime, mode);
    const locked = setGuess(puzzle, p, lime.id, 0, "Z", mode); // confirmed letters cannot change
    assert.match(locked.error ?? "", /already confirmed as L/);
    assert.equal(locked.progress, p);
    const conflict = setGuess(puzzle, p, fast.id, 0, "L", mode); // L already belongs to another number
    assert.match(conflict.error ?? "", /L is already confirmed/);
    assert.equal(conflict.progress, p);
  }
});

test("auto-fill on: a provisional letter belongs to one number at a time", () => {
  const a = setGuess(puzzle, emptyProgress, fast.id, 0, "X", AUTO).progress; // number for F
  const b = setGuess(puzzle, a, fast.id, 3, "X", AUTO).progress; // number for T
  assert.equal(shown(b, fast.id), "___X");
  assert.equal(shown(b, MESSAGE_ROW), "X________");
});

test("auto-fill on: completion is detected when the message is fully revealed", () => {
  let p = solve(emptyProgress, lime, AUTO);
  assert.equal(isComplete(puzzle, p), false);
  p = solve(p, fast, AUTO);
  assert.equal(isComplete(puzzle, p), true);
  assert.ok(isClueSolved(p, flea)); // solved itself through shared numbers
});

test("hints reveal the correct letters", () => {
  assert.equal(bestHintNumber(puzzle, emptyProgress), num("E")); // E fills the most tiles
  const manual = revealTile(puzzle, emptyProgress, lime.id, 3, MANUAL);
  assert.equal(shown(manual, lime.id), "___E");
  assert.equal(shown(manual, MESSAGE_ROW), "_________");
  const auto = revealTile(puzzle, emptyProgress, lime.id, 3, AUTO);
  assert.equal(shown(auto, MESSAGE_ROW), "___E___E_");
  const clue = revealClue(puzzle, auto, fast, AUTO);
  assert.equal(shown(clue, fast.id), "FAST");
  assert.equal(clue.hints, 2);
});

test("generator rejects invalid configurations", () => {
  const base = { id: "bad", level: 1 };
  assert.throws(() => buildPuzzle({ ...base, message: "HELLO", clues: [["x", "HELP"]] }), /not covered.*O/);
  assert.throws(() => buildPuzzle({ ...base, message: "HI 5", clues: [["x", "HI"]] }), /letters/);
  assert.throws(() => buildPuzzle({ ...base, message: "HI", clues: [] }), /no clues/);
  const broken = { ...puzzle, solution: { ...puzzle.solution, [num("T")]: "I" } };
  assert.ok(validatePuzzle(broken).includes("two numbers share a letter"));
});

test("all 1000 levels and a month of dailies are valid, unique, phone-sized and start easy", () => {
  assert.equal(LEVEL_COUNT, 1000);
  const all = Array.from({ length: LEVEL_COUNT }, (_, i) => getPuzzle(levelId(i + 1)));
  const dailies = Array.from({ length: 30 }, (_, d) => getPuzzle(`daily-2026-01-${String(d + 1).padStart(2, "0")}`));
  for (const p of [...all, ...dailies]) {
    assert.deepEqual(validatePuzzle(p), [], p.id);
    const words = [...p.hiddenMessage.split(" "), ...p.clues.map((c) => c.answer)];
    assert.ok(words.every((w) => w.length <= 9), `${p.id} has a word too long for a 320px screen`);
  }
  assert.equal(new Set(all.map((p) => p.hiddenMessage)).size, LEVEL_COUNT);
  assert.ok(all.slice(0, 30).every((p) => p.hiddenMessage.split(" ").length === 2)); // two-word sentences first
  assert.ok(all[0].hiddenMessage.length < all[999].hiddenMessage.length);
  assert.equal(getPuzzle(levelId(7)), getPuzzle(levelId(7))); // stable
});

test("progress survives a JSON round trip", () => {
  const saved: Progress = JSON.parse(JSON.stringify(solve(emptyProgress, lime, AUTO)));
  assert.equal(shown(saved, MESSAGE_ROW), "_IME_LIE_");
});

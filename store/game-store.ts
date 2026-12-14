"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  allTiles,
  applyAutoFill,
  bestHintNumber,
  checkClue,
  clearGuess,
  emptyProgress,
  HINT_COST,
  isClueSolved,
  isComplete,
  isConfirmed,
  letterAt,
  revealClue,
  revealTile,
  reward,
  rowNumbers,
  setGuess,
  type Completion,
  type HintKind,
  type Progress,
} from "@/lib/game/engine";
import type { Puzzle } from "@/lib/game/puzzle";
import { dailyId, getPuzzle, levelId, previousDay, today } from "@/lib/game/puzzles";

/** A selected tile: which row ("msg" or a clue id) and its position in that row. */
export type Selection = { row: string; index: number };

type Saved = {
  coins: number;
  currentId: string;
  progress: Record<string, Progress>;
  completed: Record<string, Completion>;
  daily: { last: string; streak: number };
  /** On: a letter fills every tile with the same number. Off (default): each tile is filled by hand. */
  autoFill: boolean;
};

type Ui = {
  ready: boolean;
  selection: Selection | null;
  wrongClue: string | null;
  notice: string | null;
  dialog: "menu" | "hints" | "done" | null;
};

type Actions = {
  select: (selection: Selection) => void;
  typeLetter: (letter: string) => void;
  backspace: () => void;
  move: (step: 1 | -1) => void;
  check: (clueId: string) => void;
  hint: (kind: HintKind) => void;
  tick: () => void;
  open: (id: string) => void;
  restart: () => void;
  setAutoFill: (autoFill: boolean) => void;
  setDialog: (dialog: Ui["dialog"]) => void;
};

export type GameState = Saved & Ui & Actions;

export const isUnlocked = (completed: Saved["completed"], level: number) =>
  level <= 1 || levelId(level - 1) in completed;

/** Streak only counts if the last daily was solved today or yesterday. */
export const currentStreak = (daily: Saved["daily"]) =>
  daily.last === today() || daily.last === previousDay(today()) ? daily.streak : 0;

const current = (s: Saved) => {
  const puzzle = getPuzzle(s.currentId);
  return { puzzle, progress: s.progress[puzzle.id] ?? emptyProgress };
};

/** Store new progress and, the first time the message is fully decoded, pay out and record the completion. */
function commit(s: GameState, puzzle: Puzzle, progress: Progress, extra: Partial<GameState> = {}): Partial<GameState> {
  const next: Partial<GameState> = { ...extra, progress: { ...s.progress, [puzzle.id]: progress } };
  if (!isComplete(puzzle, progress) || puzzle.id in s.completed) return next;

  const isDaily = puzzle.level === 0;
  const date = puzzle.id.slice(6);
  const daily = isDaily ? { last: date, streak: s.daily.last === previousDay(date) ? s.daily.streak + 1 : 1 } : s.daily;
  const coins = reward(puzzle.level, progress, isDaily ? daily.streak : 0);
  return {
    ...next,
    daily,
    coins: (extra.coins ?? s.coins) + coins,
    completed: {
      ...s.completed,
      [puzzle.id]: { time: progress.elapsed, coins, hints: progress.hints, wrong: progress.wrong },
    },
    selection: null,
    dialog: "done",
  };
}

export const useGame = create<GameState>()(
  persist(
    (set) => ({
      coins: 100,
      currentId: levelId(1),
      progress: {},
      completed: {},
      daily: { last: "", streak: 0 },
      autoFill: false,

      ready: false,
      selection: null,
      wrongClue: null,
      notice: null,
      dialog: null,

      select: (selection) => set({ selection, notice: null }),

      typeLetter: (letter) =>
        set((s) => {
          const { puzzle, progress } = current(s);
          if (!s.selection || puzzle.id in s.completed) return {};
          const { row, index } = s.selection;
          const result = setGuess(puzzle, progress, row, index, letter, s.autoFill);
          if (result.error) return { notice: result.error };
          // Advance to the next tile in this row that is still empty.
          const length = rowNumbers(puzzle, row).length;
          const order = Array.from({ length }, (_, i) => (index + 1 + i) % length);
          const nextIndex = order.find((i) => letterAt(result.progress, row, i) === undefined);
          return commit(s, puzzle, result.progress, {
            selection: nextIndex === undefined ? s.selection : { row, index: nextIndex },
            wrongClue: null,
            notice: null,
          });
        }),

      backspace: () =>
        set((s) => {
          const { puzzle, progress } = current(s);
          if (!s.selection || puzzle.id in s.completed) return {};
          const { row } = s.selection;
          const numbers = rowNumbers(puzzle, row);
          let index = s.selection.index;
          // On an empty or locked tile, step back to the previous editable one, like a text field.
          if (letterAt(progress, row, index) === undefined || isConfirmed(progress, numbers[index])) {
            const previous = numbers.slice(0, index).findLastIndex((n) => !isConfirmed(progress, n));
            if (previous >= 0) index = previous;
          }
          return commit(s, puzzle, clearGuess(puzzle, progress, row, index, s.autoFill), {
            selection: { row, index },
            wrongClue: null,
            notice: null,
          });
        }),

      move: (step) =>
        set((s) => {
          if (!s.selection) return {};
          const length = rowNumbers(getPuzzle(s.currentId), s.selection.row).length;
          return { selection: { ...s.selection, index: (s.selection.index + step + length) % length } };
        }),

      check: (clueId) =>
        set((s) => {
          const { puzzle, progress } = current(s);
          const { progress: next, result } = checkClue(puzzle, progress, clueId, s.autoFill);
          if (result === "incomplete") return { notice: "Fill every tile in this clue first." };
          if (result === "wrong") {
            return commit(s, puzzle, next, { wrongClue: clueId, notice: "Not quite — try another word." });
          }
          return commit(s, puzzle, next, { wrongClue: null, notice: s.autoFill ? "Correct! Letters revealed everywhere." : "Correct! Now fill those numbers in wherever they appear.",
          });
        }),

      hint: (kind) =>
        set((s) => {
          const { puzzle, progress } = current(s);
          const cost = HINT_COST[kind];
          if (puzzle.id in s.completed) return { dialog: null };
          if (s.coins < cost) return { notice: `You need ${cost} coins for that hint.`, dialog: null };
          const paid = { coins: s.coins - cost, dialog: null, wrongClue: null };

          if (kind === "clue") {
            const picked = puzzle.clues.find((c) => c.id === s.selection?.row);
            const clue = picked && !isClueSolved(progress, picked) ? picked : puzzle.clues.find((c) => !isClueSolved(progress, c));
            if (!clue) return { dialog: null };
            return commit(s, puzzle, revealClue(puzzle, progress, clue, s.autoFill), {
              ...paid,
              notice: `Revealed: ${clue.answer}`,
            });
          }

          // Use the selected tile if its number is still unknown, else the number that unlocks the most tiles.
          const selectedNumber = s.selection ? rowNumbers(puzzle, s.selection.row)[s.selection.index] : undefined;
          const best = bestHintNumber(puzzle, progress);
          const target =
            s.selection && selectedNumber !== undefined && !isConfirmed(progress, selectedNumber)
              ? s.selection
              : allTiles(puzzle).find((tile) => tile.n === best);
          if (!target) return { dialog: null, notice: "Every number is already known — fill in the tiles." };
          const selection = { row: target.row, index: target.index };
          const n = rowNumbers(puzzle, target.row)[target.index];

          if (kind === "letter") {
            return commit(s, puzzle, revealTile(puzzle, progress, target.row, target.index, s.autoFill), {
              ...paid,
              selection,
              notice: `Number ${n} is ${puzzle.solution[n]}.`,
            });
          }
          const pointed = allTiles(puzzle).find((tile) => tile.n === best);
          if (!pointed) return { dialog: null };
          return commit(s, puzzle, { ...progress, hints: progress.hints + 1 }, {
            ...paid,
            selection: { row: pointed.row, index: pointed.index },
            notice: `Work on number ${pointed.n} — it unlocks the most tiles.`,
          });
        }),

      tick: () =>
        set((s) => {
          const { puzzle, progress } = current(s);
          if (puzzle.id in s.completed || s.dialog) return {};
          return { progress: { ...s.progress, [puzzle.id]: { ...progress, elapsed: progress.elapsed + 1 } } };
        }),

      open: (id) =>
        set((s) => {
          const puzzle = getPuzzle(id);
          if (!isUnlocked(s.completed, puzzle.level)) return {};
          // Unfinished dailies from earlier days can never be resumed, so drop them.
          const progress = Object.fromEntries(
            Object.entries(s.progress).filter(([key]) => !key.startsWith("daily-") || key === dailyId(today())),
          );
          const saved = progress[puzzle.id];
          if (s.autoFill && saved) progress[puzzle.id] = applyAutoFill(puzzle, saved);
          return { currentId: puzzle.id, progress, selection: null, wrongClue: null, notice: null, dialog: null };
        }),

      restart: () =>
        set((s) => {
          if (s.currentId in s.completed) return {};
          const progress = { ...s.progress };
          delete progress[s.currentId];
          return { progress, selection: null, wrongClue: null, notice: null, dialog: null };
        }),

      setAutoFill: (autoFill) =>
        set((s) => {
          const { puzzle, progress } = current(s);
          return autoFill ? commit(s, puzzle, applyAutoFill(puzzle, progress), { autoFill }) : { autoFill };
        }),

      setDialog: (dialog) => set({ dialog }),
    }),
    {
      name: "cipher-clues-save",
      version: 2,
      // v1 stored guesses per number and had 8 hand-made levels; boards and level ids do not carry over.
      migrate: (old) => ({ ...(old as Saved), progress: {}, completed: {}, currentId: levelId(1), autoFill: false }),
      skipHydration: true, // rehydrated in an effect so server and first client render match
      partialize: ({ coins, currentId, progress, completed, daily, autoFill }): Saved => ({
        coins,
        currentId,
        progress,
        completed,
        daily,
        autoFill,
      }),
    },
  ),
);

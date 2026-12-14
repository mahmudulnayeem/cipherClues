"use client";

import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { useEffect, useState, type ReactNode } from "react";
import {
  achievements,
  emptyProgress,
  HINT_COST,
  isClueSolved,
  isConfirmed,
  letterAt,
  messageProgress,
  rowNumbers,
  type HintKind,
  type Progress,
} from "@/lib/game/engine";
import type { Clue, Puzzle } from "@/lib/game/puzzle";
import { dailyId, getPuzzle, LEVEL_COUNT, levelId, today } from "@/lib/game/puzzles";
import { currentStreak, isUnlocked, useGame } from "@/store/game-store";
import { Tile, type TileState } from "./Tile";

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
const title = (puzzle: Puzzle) => (puzzle.level === 0 ? "Daily puzzle" : `Level ${puzzle.level}`);

export function Game() {
  const ready = useGame((s) => s.ready);
  const currentId = useGame((s) => s.currentId);
  const progress = useGame((s) => s.progress[s.currentId]) ?? emptyProgress;
  const dialog = useGame((s) => s.dialog);
  const puzzle = getPuzzle(currentId);

  useEffect(() => {
    void Promise.resolve(useGame.persist.rehydrate()).then(() => useGame.setState({ ready: true }));
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js");
    }

    const timer = setInterval(() => {
      if (document.visibilityState === "visible") useGame.getState().tick();
    }, 1000);

    const onKey = (event: KeyboardEvent) => {
      const game = useGame.getState();
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === "Escape") return game.setDialog(null);
      if (game.dialog) return;
      const onTile = event.target instanceof HTMLElement && (event.target === document.body || "tile" in event.target.dataset);
      if (/^[a-zA-Z]$/.test(event.key)) game.typeLetter(event.key);
      else if (event.key === "Backspace" || event.key === "Delete") game.backspace();
      else if (event.key === "ArrowLeft") game.move(-1);
      else if (event.key === "ArrowRight") game.move(1);
      else if (event.key === "Enter" && onTile && game.selection && game.selection.row !== "msg") {
        event.preventDefault();
        game.check(game.selection.row);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearInterval(timer);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  if (!ready) {
    return <p className="m-auto font-display text-xl text-muted italic">Unrolling the parchment…</p>;
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col px-3 pb-56">
        <Header puzzle={puzzle} progress={progress} />
        <main key={puzzle.id} className="flex flex-col gap-4">
          <HiddenMessage puzzle={puzzle} progress={progress} />
          <ol className="flex flex-col gap-2.5">
            {puzzle.clues.map((clue, i) => (
              <ClueCard key={clue.id} puzzle={puzzle} progress={progress} clue={clue} position={i + 1} />
            ))}
          </ol>
        </main>
      </div>
      <Keyboard puzzle={puzzle} progress={progress} />
      <AnimatePresence>
        {dialog === "menu" && <Menu key="menu" />}
        {dialog === "hints" && <Hints key="hints" />}
        {dialog === "done" && <Completion key="done" puzzle={puzzle} />}
      </AnimatePresence>
    </MotionConfig>
  );
}

function Header({ puzzle, progress }: { puzzle: Puzzle; progress: Progress }) {
  const coins = useGame((s) => s.coins);
  const setDialog = useGame((s) => s.setDialog);
  const percent = Math.round(messageProgress(puzzle, progress) * 100);
  return (
    <header className="sticky top-0 z-10 -mx-3 mb-3 bg-paper/90 px-3 pt-3 pb-2 backdrop-blur">
      <div className="flex items-center gap-2">
        {/* Same mark as app/icon.svg (the favicon). */}
        <svg viewBox="0 0 64 64" className="size-10 shrink-0" aria-hidden>
          <path d="M32 3 57 17.5v29L32 61 7 46.5v-29z" fill="#15803d" stroke="#14532d" strokeWidth="3" strokeLinejoin="round" />
          <path d="M41 23a12.5 12.5 0 1 0 0 18" fill="none" stroke="#fff" strokeWidth="5.5" strokeLinecap="round" />
          <circle cx="43" cy="32" r="3.6" fill="#f59e0b" />
        </svg>
        <div className="min-w-0 flex-1">
          <h1 className="sr-only">Cipher Clues</h1>
          <p className="truncate font-display text-lg leading-tight font-bold">{title(puzzle)}</p>
          <p className="text-sm text-muted tabular-nums">{clock(progress.elapsed)}</p>
        </div>
        <p className="flex items-center gap-1.5 rounded-full border border-line bg-card px-3 py-1.5 text-sm font-semibold tabular-nums shadow-sm">
          <svg viewBox="0 0 20 20" className="size-4" aria-hidden>
            <circle cx="10" cy="10" r="9" fill="#f59e0b" stroke="#b45309" strokeWidth="1.5" />
            <circle cx="10" cy="10" r="5" fill="none" stroke="#b45309" strokeWidth="1.5" />
          </svg>
          {coins}
          <span className="sr-only"> coins</span>
        </p>
        <button
          type="button"
          onClick={() => setDialog("menu")}
          aria-label="Settings and levels"
          className="grid size-10 cursor-pointer place-items-center rounded-full border border-line bg-card text-lg shadow-sm transition active:scale-95"
        >
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </button>
      </div>
      <div
        role="progressbar"
        aria-label="Hidden message decoded"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="mt-2 h-1.5 overflow-hidden rounded-full bg-line/70"
      >
        <motion.div className="h-full rounded-full bg-good" animate={{ width: `${percent}%` }} initial={false} />
      </div>
    </header>
  );
}

/** Renders one tile, wired to the shared number mapping and selection. */
function Cell({ puzzle, progress, row, index }: { puzzle: Puzzle; progress: Progress; row: string; index: number }) {
  const selection = useGame((s) => s.selection);
  const wrongClue = useGame((s) => s.wrongClue);
  const select = useGame((s) => s.select);
  const done = useGame((s) => puzzle.id in s.completed);
  const number = rowNumbers(puzzle, row)[index];
  // A finished puzzle always shows its full solution, including clues the player never needed.
  const letter = done ? puzzle.solution[number] : letterAt(progress, row, index);
  const selectedNumber = selection ? rowNumbers(puzzle, selection.row)[selection.index] : undefined;
  const selected = selection?.row === row && selection.index === index;
  let state: TileState = "empty";
  if (done || (letter && isConfirmed(progress, number))) state = "confirmed";
  else if (letter) state = wrongClue === row ? "wrong" : "guess";
  return (
    <Tile
      number={number}
      letter={letter}
      state={state}
      selected={selected}
      linked={!selected && selectedNumber === number}
      onSelect={() => select({ row, index })}
    />
  );
}

function HiddenMessage({ puzzle, progress }: { puzzle: Puzzle; progress: Progress }) {
  const solved = useGame((s) => puzzle.id in s.completed);
  const setDialog = useGame((s) => s.setDialog);
  const starts = puzzle.encodedMessage.map((_, w) => puzzle.encodedMessage.slice(0, w).flat().length);
  return (
    <section aria-label="Hidden message" className="rounded-2xl border border-line bg-card/70 px-2 py-4 shadow-sm">
      <h2 className="mb-3 text-center text-xs font-semibold tracking-[0.2em] text-muted uppercase">Hidden message</h2>
      <div className="flex flex-wrap justify-center gap-x-[calc(var(--tile)*0.55)] gap-y-3">
        {puzzle.encodedMessage.map((word, w) => (
          <span key={w} className="flex">
            {word.map((_, k) => (
              <Cell key={k} puzzle={puzzle} progress={progress} row="msg" index={starts[w] + k} />
            ))}
          </span>
        ))}
      </div>
      {solved && (
        <button
          type="button"
          onClick={() => setDialog("done")}
          className="mx-auto mt-4 block cursor-pointer rounded-full bg-good px-4 py-1.5 text-sm font-semibold text-white"
        >
          Solved ✓ — view result
        </button>
      )}
    </section>
  );
}

function ClueCard(props: { puzzle: Puzzle; progress: Progress; clue: Clue; position: number }) {
  const { puzzle, progress, clue, position } = props;
  const wrong = useGame((s) => s.wrongClue === clue.id);
  const check = useGame((s) => s.check);
  const solved = useGame((s) => puzzle.id in s.completed) || isClueSolved(progress, clue);
  const filled = clue.encodedAnswer.every((_, i) => letterAt(progress, clue.id, i));
  return (
    <motion.li
      animate={wrong ? { x: [0, -7, 7, -5, 5, 0] } : { x: 0 }}
      transition={{ duration: 0.35 }}
      className={`rounded-2xl border px-3 py-2.5 shadow-sm transition-colors ${
        solved ? "border-good/40 bg-good/10" : wrong ? "border-bad/50 bg-bad-soft/40" : "border-line bg-card/70"
      }`}
    >
      <div className="mb-2 flex items-center gap-2">
        <h3 className="min-w-0 flex-1 font-display text-[1.05rem] leading-snug">
          <span className="mr-1.5 text-sm text-muted tabular-nums">{position}.</span>
          {clue.question}
        </h3>
        {solved ? (
          <span className="text-sm font-semibold text-good-deep">✓ Solved</span>
        ) : (
          <button
            type="button"
            onClick={() => check(clue.id)}
            disabled={!filled}
            className="cursor-pointer rounded-full bg-ink px-3.5 py-1.5 text-sm font-semibold text-paper transition active:scale-95 disabled:cursor-default disabled:bg-line disabled:text-muted"
          >
            Check
          </button>
        )}
      </div>
      <div className="flex">
        {clue.encodedAnswer.map((_, i) => (
          <Cell key={i} puzzle={puzzle} progress={progress} row={clue.id} index={i} />
        ))}
      </div>
    </motion.li>
  );
}

const KEY_ROWS = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];

function Keyboard({ puzzle, progress }: { puzzle: Puzzle; progress: Progress }) {
  const notice = useGame((s) => s.notice);
  const typeLetter = useGame((s) => s.typeLetter);
  const backspace = useGame((s) => s.backspace);
  const setDialog = useGame((s) => s.setDialog);
  const hasSelection = useGame((s) => s.selection !== null);
  const confirmed = new Set(progress.confirmed.map((n) => puzzle.solution[n]));
  const guessed = new Set(Object.values(progress.entries));
  const key = "h-11 cursor-pointer rounded-lg text-base font-semibold shadow-sm transition active:scale-95";
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-paper/95 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur">
      <div className="mx-auto max-w-xl px-1.5">
        <p role="status" aria-live="polite" className="flex min-h-9 items-center justify-center px-2 text-center text-sm">
          {notice ?? (hasSelection ? "" : <span className="text-muted">Tap a tile, then type a letter.</span>)}
        </p>
        <div className="flex flex-col gap-1.5">
          {KEY_ROWS.map((row, r) => (
            <div key={row} className="flex justify-center gap-1">
              {r === 2 && (
                <button type="button" onClick={() => setDialog("hints")} className={`${key} max-w-20 flex-[1.6] bg-accent text-sm text-white`}>
                  💡 Hint
                </button>
              )}
              {[...row].map((letter) => (
                <button
                  key={letter}
                  type="button"
                  onClick={() => typeLetter(letter)}
                  aria-label={confirmed.has(letter) ? `${letter}, already confirmed` : letter}
                  className={`${key} max-w-11 flex-1 ${
                    confirmed.has(letter)
                      ? "bg-good/25 text-good-deep"
                      : guessed.has(letter)
                        ? "bg-card text-guess ring-1 ring-guess/50"
                        : "bg-card"
                  }`}
                >
                  {letter}
                </button>
              ))}
              {r === 2 && (
                <button type="button" onClick={backspace} aria-label="Backspace" className={`${key} max-w-16 flex-[1.4] bg-line`}>
                  ⌫
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Sheet({ label, children }: { label: string; children: ReactNode }) {
  const setDialog = useGame((s) => s.setDialog);
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={() => setDialog(null)}
      className="fixed inset-0 z-30 flex items-end justify-center bg-ink/45 p-3 sm:items-center"
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        initial={{ y: 40, scale: 0.96 }}
        animate={{ y: 0, scale: 1 }}
        exit={{ y: 40, scale: 0.96 }}
        onClick={(event) => event.stopPropagation()}
        className="max-h-[88dvh] w-full max-w-md overflow-y-auto rounded-3xl border border-line bg-paper p-5 shadow-2xl"
      >
        <div className="mb-3 flex items-center">
          <h2 className="flex-1 font-display text-2xl font-bold">{label}</h2>
          <button
            type="button"
            autoFocus
            onClick={() => setDialog(null)}
            aria-label="Close"
            className="grid size-9 cursor-pointer place-items-center rounded-full bg-line/60 text-lg"
          >
            ×
          </button>
        </div>
        {children}
      </motion.div>
    </motion.div>
  );
}

const HINTS: { kind: HintKind; name: string; detail: string }[] = [
  { kind: "tile", name: "Point the way", detail: "Highlights the most useful unsolved number." },
  { kind: "letter", name: "Reveal a letter", detail: "Confirms the selected number everywhere." },
  { kind: "clue", name: "Reveal a clue", detail: "Solves the selected (or next) clue." },
];

function Hints() {
  const coins = useGame((s) => s.coins);
  const hint = useGame((s) => s.hint);
  return (
    <Sheet label="Hints">
      <p className="mb-3 text-sm text-muted">You have 🪙 {coins}. Each hint also lowers your reward a little.</p>
      <ul className="flex flex-col gap-2">
        {HINTS.map(({ kind, name, detail }) => (
          <li key={kind}>
            <button
              type="button"
              onClick={() => hint(kind)}
              disabled={coins < HINT_COST[kind]}
              className="flex w-full cursor-pointer items-center gap-3 rounded-2xl border border-line bg-card p-3 text-left transition active:scale-[0.98] disabled:cursor-default disabled:opacity-50"
            >
              <span className="flex-1">
                <span className="block font-semibold">{name}</span>
                <span className="block text-sm text-muted">{detail}</span>
              </span>
              <span className="rounded-full bg-accent px-2.5 py-1 text-sm font-semibold text-white tabular-nums">
                🪙 {HINT_COST[kind]}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}

const PAGE_SIZE = 20;

function Menu() {
  const completed = useGame((s) => s.completed);
  const currentId = useGame((s) => s.currentId);
  const daily = useGame((s) => s.daily);
  const open = useGame((s) => s.open);
  const restart = useGame((s) => s.restart);
  const autoFill = useGame((s) => s.autoFill);
  const setAutoFill = useGame((s) => s.setAutoFill);
  const currentLevel = getPuzzle(currentId).level;
  const pages = Math.ceil(LEVEL_COUNT / PAGE_SIZE);
  const [page, setPage] = useState(Math.max(0, Math.ceil(currentLevel / PAGE_SIZE) - 1));
  const solvedCount = Object.keys(completed).filter((id) => id.startsWith("level-")).length;
  const todayId = dailyId(today());
  const streak = currentStreak(daily);
  const pager = "grid size-8 cursor-pointer place-items-center rounded-full bg-line/60 text-lg disabled:cursor-default disabled:opacity-40";
  const label = "mt-5 mb-2 text-xs font-semibold tracking-[0.2em] text-muted uppercase";
  return (
    <Sheet label="Menu">
      <button
        type="button"
        onClick={() => open(todayId)}
        className="flex w-full cursor-pointer items-center gap-3 rounded-2xl bg-ink p-4 text-left text-paper transition active:scale-[0.98]"
      >
        <span className="text-3xl" aria-hidden>
          📜
        </span>
        <span className="flex-1">
          <span className="block font-display text-lg font-bold">Daily puzzle</span>
          <span className="block text-sm opacity-80">
            {todayId in completed ? "Solved today — come back tomorrow" : "A new message every day"}
          </span>
        </span>
        <span className="text-right text-sm">
          <span className="block text-xl font-bold tabular-nums">🔥 {streak}</span>day streak
        </span>
      </button>

      <h3 className={label}>Settings</h3>
      <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-line bg-card p-3">
        <span className="flex-1">
          <span className="block font-semibold">Auto-fill matching numbers</span>
          <span className="block text-sm text-muted">
            {autoFill
              ? "A letter appears on every tile with the same number."
              : "Off: you fill in every tile yourself, clues and hidden message."}
          </span>
        </span>
        <input
          type="checkbox"
          role="switch"
          checked={autoFill}
          onChange={(event) => setAutoFill(event.target.checked)}
          className="size-6 cursor-pointer accent-good"
        />
      </label>

      <div className="mt-5 mb-2 flex items-center gap-2">
        <h3 className="flex-1 text-xs font-semibold tracking-[0.2em] text-muted uppercase">
          Levels · {solvedCount}/{LEVEL_COUNT}
        </h3>
        <button type="button" onClick={() => setPage(page - 1)} disabled={page === 0} aria-label="Previous levels" className={pager}>
          ‹
        </button>
        <span className="text-sm text-muted tabular-nums">
          {page * PAGE_SIZE + 1}–{Math.min(LEVEL_COUNT, (page + 1) * PAGE_SIZE)}
        </span>
        <button type="button" onClick={() => setPage(page + 1)} disabled={page >= pages - 1} aria-label="Next levels" className={pager}>
          ›
        </button>
      </div>
      <ul className="grid grid-cols-5 gap-2">
        {Array.from({ length: Math.min(PAGE_SIZE, LEVEL_COUNT - page * PAGE_SIZE) }, (_, i) => page * PAGE_SIZE + i + 1).map((level) => {
          const id = levelId(level);
          const unlocked = isUnlocked(completed, level);
          const done = id in completed;
          return (
            <li key={id}>
              <button
                type="button"
                onClick={() => open(id)}
                disabled={!unlocked}
                aria-label={`Level ${level}${done ? ", solved" : unlocked ? "" : ", locked"}`}
                aria-current={id === currentId}
                className={`h-12 w-full cursor-pointer rounded-xl border font-display text-base font-bold tabular-nums transition active:scale-95 disabled:cursor-default aria-[current=true]:ring-2 aria-[current=true]:ring-accent ${
                  done ? "border-good/50 bg-good/20 text-good-deep" : unlocked ? "border-line bg-card" : "border-line/60 bg-line/30 text-muted"
                }`}
              >
                {unlocked ? level : "🔒"}
              </button>
            </li>
          );
        })}
      </ul>

      <h3 className={label}>Achievements</h3>
      <ul className="grid grid-cols-2 gap-2">
        {achievements(completed, LEVEL_COUNT, streak).map((a) => (
          <li key={a.name} className={`rounded-xl border border-line p-2.5 text-sm ${a.done ? "bg-card" : "opacity-55"}`}>
            <span className="block font-semibold">
              {a.done ? "🏅 " : "○ "}
              {a.name}
            </span>
            <span className="text-muted">{a.detail}</span>
          </li>
        ))}
      </ul>

      {!(currentId in completed) && (
        <button
          type="button"
          onClick={() => window.confirm("Clear your progress on this puzzle?") && restart()}
          className="mt-5 w-full cursor-pointer rounded-full border border-bad/50 py-2.5 text-sm font-semibold text-bad"
        >
          Restart this puzzle
        </button>
      )}
    </Sheet>
  );
}

function Completion({ puzzle }: { puzzle: Puzzle }) {
  const result = useGame((s) => s.completed[puzzle.id]);
  const streak = useGame((s) => currentStreak(s.daily));
  const open = useGame((s) => s.open);
  const setDialog = useGame((s) => s.setDialog);
  const next = puzzle.level > 0 && puzzle.level < LEVEL_COUNT ? levelId(puzzle.level + 1) : undefined;
  if (!result) return null;
  const letters = [...puzzle.hiddenMessage];
  return (
    <Sheet label="Message decoded!">
      <p className="my-4 text-center font-display text-2xl leading-snug font-bold text-good-deep" aria-label={puzzle.hiddenMessage}>
        {letters.map((letter, i) => (
          <motion.span
            key={i}
            aria-hidden
            className="inline-block whitespace-pre"
            initial={{ y: 18, opacity: 0, rotate: -12 }}
            animate={{ y: 0, opacity: 1, rotate: 0 }}
            transition={{ delay: 0.15 + i * 0.04, type: "spring", stiffness: 400, damping: 18 }}
          >
            {letter}
          </motion.span>
        ))}
      </p>
      <dl className="grid grid-cols-3 gap-2 text-center">
        {[
          ["Time", clock(result.time)],
          ["Coins earned", `+${result.coins}`],
          puzzle.level === 0 ? ["Streak", `🔥 ${streak}`] : ["Hints used", String(result.hints)],
        ].map(([name, value]) => (
          <div key={name} className="rounded-2xl border border-line bg-card p-3">
            <dt className="text-xs text-muted">{name}</dt>
            <dd className="font-display text-xl font-bold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <button
        type="button"
        onClick={() => (next ? open(next) : setDialog("menu"))}
        className="mt-5 w-full cursor-pointer rounded-full bg-accent py-3 font-semibold text-white shadow transition active:scale-[0.98]"
      >
        {next ? "Next level →" : "Back to menu"}
      </button>
    </Sheet>
  );
}

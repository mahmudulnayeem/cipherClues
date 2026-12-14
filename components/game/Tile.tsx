"use client";

import { motion } from "framer-motion";

export type TileState = "empty" | "guess" | "confirmed" | "wrong";

type Props = {
  number: number;
  letter?: string;
  state: TileState;
  selected: boolean;
  /** Another tile with the same number is selected. */
  linked: boolean;
  onSelect: () => void;
};

const face: Record<TileState, string> = {
  empty: "bg-card text-muted",
  guess: "bg-card text-guess italic",
  confirmed: "bg-good text-white",
  wrong: "bg-bad-soft text-bad italic",
};

const describe: Record<TileState, string> = {
  empty: "empty",
  guess: "your guess",
  confirmed: "confirmed",
  wrong: "incorrect guess",
};

export function Tile({ number, letter, state, selected, linked, onSelect }: Props) {
  const edge = selected ? "bg-accent" : linked ? "bg-accent/55" : state === "confirmed" ? "bg-good-deep" : "bg-line";
  const fill = selected && state !== "confirmed" ? "bg-select" : linked && state === "empty" ? "bg-select/60" : "";
  return (
    <button
      type="button"
      data-tile
      onClick={onSelect}
      aria-pressed={selected}
      aria-label={`Number ${number}: ${letter ?? "blank"}, ${describe[state]}`}
      className="group flex w-(--tile) shrink-0 cursor-pointer flex-col items-center px-px outline-none"
    >
      <span className="block w-full drop-shadow-[0_1.5px_1px_rgba(18,59,56,0.28)] transition-transform group-focus-visible:scale-110 group-active:scale-95">
        <span className={`hex block p-[2px] transition-colors ${edge}`}>
          <span
            className={`hex flex aspect-[1/1.12] items-center justify-center font-display text-[calc(var(--tile)*0.5)] font-semibold transition-colors ${face[state]} ${fill}`}
          >
            <motion.span
              key={`${letter ?? ""}${state === "confirmed"}`}
              initial={{ scale: 0.3, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 500, damping: 22 }}
            >
              {letter ?? "·"}
            </motion.span>
          </span>
        </span>
      </span>
      <span className="mt-0.5 text-[max(0.62rem,calc(var(--tile)*0.3))] leading-none font-medium text-muted tabular-nums">
        {number}
      </span>
    </button>
  );
}

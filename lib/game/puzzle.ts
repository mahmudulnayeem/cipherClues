// Puzzle model + generator. One global letter<->number mapping per puzzle.

export type Clue = {
  id: string;
  question: string;
  answer: string;
  encodedAnswer: number[];
};

export type Puzzle = {
  id: string;
  /** 1-based level; 0 for the daily puzzle. */
  level: number;
  hiddenMessage: string;
  /** One array of numbers per word. */
  encodedMessage: number[][];
  clues: Clue[];
  solution: Record<number, string>;
};

export type PuzzleDef = {
  id: string;
  level: number;
  message: string;
  clues: readonly (readonly [question: string, answer: string])[];
};

/** Deterministic PRNG (FNV hash -> mulberry32) so a puzzle id always yields the same numbering. */
export function seeded(seed: string): () => number {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), h | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Returns a list of problems; empty means the puzzle is consistent and solvable. */
export function validatePuzzle(p: Puzzle): string[] {
  const errors: string[] = [];
  const letters = Object.values(p.solution);
  if (letters.some((l) => !/^[A-Z]$/.test(l))) errors.push("solution contains a non-letter");
  if (new Set(letters).size !== letters.length) errors.push("two numbers share a letter");

  const decode = (ns: number[]) => ns.map((n) => p.solution[n] ?? "?").join("");
  if (p.encodedMessage.length === 0) errors.push("empty message");
  if (p.encodedMessage.map(decode).join(" ") !== p.hiddenMessage) errors.push("message does not decode");

  if (p.clues.length === 0) errors.push("no clues");
  if (new Set(p.clues.map((c) => c.id)).size !== p.clues.length) errors.push("duplicate clue id");
  if (new Set(p.clues.map((c) => c.answer)).size !== p.clues.length) errors.push("duplicate clue answer");
  for (const c of p.clues) {
    if (!c.question.trim()) errors.push(`clue ${c.id} has no question`);
    if (c.answer.length < 2) errors.push(`clue ${c.id} answer too short`);
    if (decode(c.encodedAnswer) !== c.answer) errors.push(`clue ${c.id} does not decode`);
  }

  // Solvable: every number in the hidden message is revealed by at least one clue.
  const inClues = new Set(p.clues.flatMap((c) => c.encodedAnswer));
  const uncovered = [...new Set(p.encodedMessage.flat())].filter((n) => !inClues.has(n));
  if (uncovered.length) errors.push(`message letters not covered by clues: ${decode(uncovered)}`);
  return errors;
}

export function buildPuzzle(def: PuzzleDef): Puzzle {
  const message = def.message.trim().toUpperCase();
  const answers = def.clues.map(([, answer]) => answer.trim().toUpperCase());
  if (!/^[A-Z]+( [A-Z]+)*$/.test(message)) throw new Error(`${def.id}: message must be letters and single spaces`);
  for (const a of answers) if (!/^[A-Z]+$/.test(a)) throw new Error(`${def.id}: answer "${a}" must be letters only`);

  const letters = [...new Set((message + answers.join("")).replace(/ /g, ""))].sort();
  const numbers = letters.map((_, i) => i + 1);
  const random = seeded(def.id);
  for (let i = numbers.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [numbers[i], numbers[j]] = [numbers[j], numbers[i]];
  }
  const toNumber = new Map(letters.map((l, i) => [l, numbers[i]]));
  const encode = (word: string) => [...word].map((l) => toNumber.get(l) ?? 0);

  const puzzle: Puzzle = {
    id: def.id,
    level: def.level,
    hiddenMessage: message,
    encodedMessage: message.split(" ").map(encode),
    clues: def.clues.map(([question], i) => ({
      id: `${def.id}-c${i + 1}`,
      question,
      answer: answers[i],
      encodedAnswer: encode(answers[i]),
    })),
    solution: Object.fromEntries(letters.map((l, i) => [numbers[i], l])),
  };
  const errors = validatePuzzle(puzzle);
  if (errors.length) throw new Error(`${def.id}: ${errors.join("; ")}`);
  return puzzle;
}

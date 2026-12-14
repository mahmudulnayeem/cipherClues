// Puzzle content. Levels are composed from the word lists below (short, easy sentences first);
// clues are picked from CLUE_BANK so they cover every letter of the hidden message.
// Everything is seeded by level number, so a level is identical on every device and visit.
import { buildPuzzle, seeded, type Puzzle } from "./puzzle.ts";

/** Subjects with verbs and adjectives that make sense for them. */
const SUBJECTS: [noun: string, verbs: string, adjectives: string][] = [
  ["BIRDS", "SING FLY NEST", "SMALL HAPPY WILD"],
  ["CATS", "NAP PURR HIDE", "LAZY SOFT SLY"],
  ["DOGS", "BARK RUN PLAY", "LOYAL HAPPY BRAVE"],
  ["FISH", "SWIM GLIDE HIDE", "TINY SHINY QUICK"],
  ["BEES", "BUZZ HUM WORK", "BUSY TINY GOLDEN"],
  ["STARS", "SHINE GLOW FADE", "BRIGHT DISTANT SILENT"],
  ["RIVERS", "FLOW BEND RISE", "DEEP WIDE CALM"],
  ["WINDS", "BLOW HOWL SHIFT", "COLD WARM STRONG"],
  ["TREES", "GROW SWAY BLOOM", "TALL OLD GREEN"],
  ["KIDS", "LAUGH PLAY DREAM", "HAPPY NOISY CLEVER"],
  ["WAVES", "CRASH ROLL RISE", "BIG GENTLE WILD"],
  ["FROGS", "JUMP CROAK SWIM", "GREEN LITTLE WET"],
  ["HORSES", "RUN GRAZE TROT", "FAST PROUD STRONG"],
  ["OWLS", "HOOT WATCH HUNT", "WISE OLD QUIET"],
  ["BELLS", "RING CHIME ECHO", "LOUD OLD SILVER"],
  ["FLOWERS", "BLOOM GROW OPEN", "SWEET FRESH PRETTY"],
  ["CLOUDS", "DRIFT GATHER PART", "DARK WHITE SOFT"],
  ["WOLVES", "HOWL HUNT ROAM", "GRAY HUNGRY WILD"],
  ["SHIPS", "SAIL FLOAT DRIFT", "OLD GRAND WOODEN"],
  ["FIRES", "BURN CRACKLE GLOW", "WARM BRIGHT SMALL"],
  ["BABIES", "SLEEP SMILE CRAWL", "TINY HAPPY SLEEPY"],
  ["LIONS", "ROAR HUNT REST", "PROUD FIERCE GOLDEN"],
  ["DUCKS", "QUACK SWIM WADDLE", "FUNNY NOISY LITTLE"],
  ["CLOCKS", "TICK CHIME STOP", "OLD LOUD TINY"],
  ["LEAVES", "FALL RUSTLE TURN", "DRY RED GOLDEN"],
  ["FRIENDS", "SHARE LAUGH HELP", "GOOD KIND TRUE"],
  ["FARMERS", "PLANT WORK RISE", "BUSY TIRED HONEST"],
  ["SNAKES", "HISS SLIDE HIDE", "LONG QUIET SLY"],
  ["RABBITS", "HOP DIG HIDE", "SHY QUICK FLUFFY"],
  ["EAGLES", "SOAR HUNT GLIDE", "PROUD BOLD MIGHTY"],
  ["CANDLES", "BURN GLOW MELT", "TALL WARM SWEET"],
  ["DRUMS", "BEAT ROLL THUMP", "LOUD DEEP BIG"],
  ["TRAINS", "RUMBLE STOP WAIT", "LONG FAST OLD"],
  ["MICE", "SQUEAK HIDE NIBBLE", "TINY SHY GRAY"],
  ["BEARS", "SLEEP FISH ROAM", "BIG BROWN HUNGRY"],
  ["SINGERS", "SING HUM BOW", "YOUNG PROUD SHY"],
  ["WHALES", "DIVE SING SWIM", "HUGE GENTLE BLUE"],
  ["PUPPIES", "PLAY YAWN WAG", "SOFT HAPPY SLEEPY"],
  ["SAILORS", "ROW SING WAVE", "BRAVE OLD TIRED"],
  ["DANCERS", "SPIN LEAP BOW", "YOUNG GRACEFUL PROUD"],
];

const WHEN = [
  "AT DAWN",
  "ALL DAY",
  "AT NIGHT",
  "EVERY MORNING",
  "IN SPRING",
  "ALL SUMMER",
  "AFTER DARK",
  "ALL WINTER",
  "BEFORE NOON",
  "IN THE RAIN",
  "EVERY EVENING",
  "AT SUNSET",
  "IN AUTUMN",
  "ALL YEAR",
  "AT MIDNIGHT",
  "ONCE MORE",
];

/** Well-known sayings, used by the daily puzzle. */
const SAYINGS = [
  "TIME FLIES",
  "BETTER LATE THAN NEVER",
  "PRACTICE MAKES PERFECT",
  "EVERY CLOUD HAS A SILVER LINING",
  "THE EARLY BIRD CATCHES THE WORM",
  "A JOURNEY BEGINS WITH A SINGLE STEP",
  "ACTIONS SPEAK LOUDER THAN WORDS",
  "FORTUNE FAVORS THE BOLD",
  "LOOK BEFORE YOU LEAP",
  "HOME IS WHERE THE HEART IS",
  "STILL WATERS RUN DEEP",
  "KNOWLEDGE IS POWER",
  "HONESTY IS THE BEST POLICY",
  "EASY COME EASY GO",
  "LIVE AND LEARN",
  "BETTER SAFE THAN SORRY",
  "HASTE MAKES WASTE",
  "SEEING IS BELIEVING",
  "TWO HEADS ARE BETTER THAN ONE",
  "NO PAIN NO GAIN",
  "ALL GOOD THINGS TAKE TIME",
  "SLOW AND STEADY WINS THE RACE",
  "MANY HANDS MAKE LIGHT WORK",
  "LAUGHTER IS THE BEST MEDICINE",
  "WELL BEGUN IS HALF DONE",
  "HOPE FOR THE BEST",
  "GREAT MINDS THINK ALIKE",
  "DREAM BIG WORK HARD",
  "KINDNESS COSTS NOTHING",
  "EVERY DAY IS A FRESH START",
];

const CLUE_BANK: [answer: string, question: string][] = [
  ["LIME", "Small green citrus fruit"],
  ["FAST", "Quick, like a cheetah"],
  ["FLEA", "Tiny jumping pest on a dog"],
  ["TABLE", "Furniture you eat dinner at"],
  ["HEART", "It pumps blood around your body"],
  ["RAVEN", "Large black bird"],
  ["EARTH", "The planet we live on"],
  ["PIG", "Farm animal that oinks"],
  ["CREAM", "Ice ___, a frozen dessert"],
  ["COFFEE", "Hot dark morning drink"],
  ["SKATES", "Boots with blades for the rink"],
  ["TRAIN", "It runs on rails"],
  ["YEAR", "Twelve months"],
  ["CANDY", "Sweet treat in a wrapper"],
  ["HOUSE", "A building people live in"],
  ["GOLD", "Precious yellow metal"],
  ["VIOLIN", "String instrument played with a bow"],
  ["SPIDER", "It spins a web"],
  ["LIBRARY", "Building full of books to borrow"],
  ["MOTHER", "Female parent"],
  ["COW", "Animal that gives milk"],
  ["BUTTER", "Yellow spread for toast"],
  ["JUICE", "Drink squeezed from fruit"],
  ["TIGER", "Big striped cat"],
  ["BLUE", "Color of a clear sky"],
  ["PUPPY", "Young dog"],
  ["SNOW", "White flakes in winter"],
  ["BEACH", "Sandy place by the sea"],
  ["PUMPKIN", "Orange vegetable carved in October"],
  ["WATCH", "Timepiece worn on the wrist"],
  ["DRAGON", "Mythical fire-breathing beast"],
  ["SHOVEL", "Tool for digging holes"],
  ["BOARD", "Flat piece of wood"],
  ["FINGER", "You have five on each hand"],
  ["VALLEY", "Low land between mountains"],
  ["SHOUT", "Yell loudly"],
  ["BOOK", "Bound pages you read"],
  ["BUTTERFLY", "Insect with colorful wings"],
  ["PEAR", "Juicy fruit shaped like a teardrop"],
  ["BALL", "Round toy that bounces"],
  ["WATER", "Rivers and oceans are full of it"],
  ["MOUSE", "Small rodent that loves cheese"],
  ["SHIRT", "Clothing with a collar and buttons"],
  ["WINTER", "The coldest season"],
  ["PILLOW", "Soft rest for your head in bed"],
  ["SAND", "Tiny grains on a beach"],
  ["SUN", "The star that lights our day"],
  ["KING", "Ruler who wears a crown"],
  ["WORLD", "The whole planet and everyone on it"],
  ["QUEEN", "A king's wife"],
  ["QUILT", "Patchwork blanket"],
  ["SQUARE", "Shape with four equal sides"],
  ["ZEBRA", "Striped horse-like animal"],
  ["PIZZA", "Round pie with cheese and tomato"],
  ["FROZEN", "Turned to ice"],
  ["ZERO", "The number before one"],
  ["JACKET", "Short coat"],
  ["JUNGLE", "Thick tropical forest"],
  ["KITE", "It flies on a string in the wind"],
  ["MONKEY", "Banana-loving tree climber"],
  ["WINDOW", "Glass you look through in a wall"],
  ["FOX", "Sly red animal with a bushy tail"],
  ["LEAF", "Green part of a tree"],
  ["GARDEN", "Where flowers and vegetables grow"],
  ["BRIDGE", "It carries a road over a river"],
  ["CHAIR", "Seat with a back"],
  ["PLANET", "Mars or Venus, for example"],
  ["ORANGE", "A fruit and a color"],
  ["DOCTOR", "Person who treats the sick"],
  ["SCHOOL", "Where children go to learn"],
  ["MARKET", "Place to buy and sell goods"],
  ["HAMMER", "Tool for hitting nails"],
  ["LADDER", "You climb it rung by rung"],
  ["POCKET", "Pouch sewn into trousers"],
  ["BASKET", "Woven container with a handle"],
  ["CASTLE", "Fortress where royalty lived"],
  ["FOREST", "Large area full of trees"],
  ["ISLAND", "Land surrounded by water"],
  ["THUNDER", "Loud rumble after lightning"],
  ["BLANKET", "Warm cover on a bed"],
  ["KITCHEN", "Room where meals are cooked"],
  ["CAMEL", "Desert animal with a hump"],
  ["BREAD", "Loaf baked from dough"],
  ["CLOUD", "White puff floating in the sky"],
  ["GRAPE", "Small fruit that grows in bunches"],
  ["HONEY", "Sweet food made by bees"],
  ["LEMON", "Sour yellow fruit"],
  ["MUSIC", "Songs and melodies"],
  ["NIGHT", "The dark hours"],
  ["OCEAN", "Vast body of salt water"],
  ["PIANO", "Instrument with black and white keys"],
  ["RADIO", "It plays broadcast music and news"],
  ["SHEEP", "Woolly farm animal"],
  ["TOWEL", "You dry yourself with it"],
  ["UNCLE", "Your parent's brother"],
  ["WHEEL", "Round part that lets a cart roll"],
  ["YOUTH", "The time of being young"],
  ["MOON", "It lights the night sky"],
  ["DOOR", "You open it to enter a room"],
  ["FARM", "Land for crops and animals"],
  ["GIFT", "A wrapped present"],
  ["HAND", "It has a palm and five fingers"],
  ["LAMP", "It lights up a desk"],
  ["MILK", "White drink from a cow"],
  ["NEST", "A bird's home"],
  ["RAIN", "Water falling from clouds"],
  ["SHIP", "Large vessel at sea"],
  ["WOLF", "Wild animal that howls"],
  ["DUCK", "Bird that quacks"],
  ["FROG", "Green pond jumper"],
  ["CROWN", "Royal headwear"],
  ["KNIFE", "Sharp tool for cutting"],
  ["VOICE", "You use it to speak and sing"],
  ["WHALE", "Largest animal in the sea"],
  ["BRUSH", "You paint or groom hair with it"],
  ["CHALK", "White stick for a blackboard"],
  ["FLAG", "Cloth emblem flown on a pole"],
  ["GLOVE", "It keeps one hand warm"],
  ["JEWEL", "Precious sparkling stone"],
  ["BICYCLE", "Two wheels and pedals"],
  ["DIAMOND", "Hardest precious gem"],
  ["MORNING", "Start of the day"],
  ["YELLOW", "Color of a banana"],
  ["PURPLE", "Color made from red and blue"],
  ["SILVER", "Shiny gray precious metal"],
  ["BUCKET", "Pail for carrying water"],
];

function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

const distinctLetters = (text: string) => new Set(text.replace(/ /g, "")).size;

/** The level list: five tiers of growing sentence length, each ordered from fewest distinct letters to most. */
function buildSentences(): string[] {
  const triples = SUBJECTS.flatMap(([noun, verbs, adjectives]) =>
    verbs.split(" ").flatMap((verb) => adjectives.split(" ").map((adjective) => ({ noun, verb, adjective }))),
  );
  const random = seeded("levels");
  const seen = new Set<string>();
  const tier = (count: number, make: () => string): string[] => {
    const sentences: string[] = [];
    while (sentences.length < count) {
      const sentence = make();
      if (seen.has(sentence)) continue;
      seen.add(sentence);
      sentences.push(sentence);
    }
    return sentences.sort((a, b) => distinctLetters(a) - distinctLetters(b));
  };
  const pick = <T>(items: readonly T[]) => items[Math.floor(random() * items.length)];
  /** Two subjects that share no noun, verb or adjective. */
  const pair = () => {
    for (;;) {
      const [a, b] = [pick(triples), pick(triples)];
      if (a.noun !== b.noun && a.verb !== b.verb && a.adjective !== b.adjective) return [a, b];
    }
  };
  const short = (t: (typeof triples)[number]) => `${t.noun} ${t.verb}`;
  const full = (t: (typeof triples)[number]) => `${t.adjective} ${t.noun} ${t.verb}`;

  return [
    ...tier(30, () => short(pick(triples))), // BIRDS SING
    ...tier(120, () => full(pick(triples))), // SMALL BIRDS SING
    ...tier(350, () => `${full(pick(triples))} ${pick(WHEN)}`), // SMALL BIRDS SING AT DAWN
    ...tier(300, () => pair().map((t, i) => (i ? short(t) : full(t))).join(" AND ")), // ... AND DOGS BARK
    ...tier(200, () => `${pair().map(full).join(" AND ")} ${pick(WHEN)}`),
  ];
}

const sentences = buildSentences();
export const LEVEL_COUNT = sentences.length;

/**
 * Choose clues whose answers cover every letter of the message (so it is always solvable),
 * plus `extra` overlapping clues that make easy levels more forgiving.
 */
function pickClues(message: string, seed: string, extra: number): [question: string, answer: string][] {
  const random = seeded(`clues-${seed}`);
  const words = new Set(message.split(" "));
  const needed = new Set(message.replace(/ /g, ""));
  const pool = CLUE_BANK.filter(([answer]) => !words.has(answer));
  const chosen: (typeof CLUE_BANK)[number][] = [];
  const gain = (answer: string) => new Set([...answer].filter((l) => needed.has(l))).size;

  while (needed.size > 0) {
    // Greedy cover; the random fraction only breaks ties, so levels do not all reuse the same words.
    const best = pool
      .filter((entry) => !chosen.includes(entry))
      .map((entry) => ({ entry, score: gain(entry[0]) + random() * 0.9 }))
      .sort((a, b) => b.score - a.score)[0];
    if (!best || best.score < 1) throw new Error(`No clue covers "${[...needed].join("")}" in "${message}"`);
    chosen.push(best.entry);
    for (const letter of best.entry[0]) needed.delete(letter);
  }

  const letters = new Set(message);
  const related = pool.filter((entry) => !chosen.includes(entry) && [...entry[0]].filter((l) => letters.has(l)).length >= 3);
  chosen.push(...shuffled(related, random).slice(0, extra));
  return shuffled(chosen, random).map(([answer, question]) => [question, answer]);
}

export const levelId = (level: number) => `level-${level}`;

const DAY_MS = 86_400_000;
export const dailyId = (date: string) => `daily-${date}`;
/** Local calendar date as YYYY-MM-DD. */
export const today = () => new Date().toLocaleDateString("en-CA");
export const previousDay = (date: string) => new Date(Date.parse(date) - DAY_MS).toISOString().slice(0, 10);

const cache = new Map<string, Puzzle>();

/** Puzzles are built on first use and cached. Unknown ids fall back to level 1. */
export function getPuzzle(id: string): Puzzle {
  const hit = cache.get(id);
  if (hit) return hit;

  const day = Math.floor(Date.parse(id.slice(6)) / DAY_MS);
  let level = 0;
  let message: string;
  if (id.startsWith("daily-") && !Number.isNaN(day)) {
    message = SAYINGS[day % SAYINGS.length];
  } else {
    level = Number(/^level-(\d+)$/.exec(id)?.[1]);
    if (!(level >= 1 && level <= LEVEL_COUNT)) return getPuzzle(levelId(1));
    message = sentences[level - 1];
  }
  const extra = level === 0 ? 0 : level <= 30 ? 2 : level <= 500 ? 1 : 0;
  const puzzle = buildPuzzle({ id, level, message, clues: pickClues(message, id, extra) });
  cache.set(id, puzzle);
  return puzzle;
}

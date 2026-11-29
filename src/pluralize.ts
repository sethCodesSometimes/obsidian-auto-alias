/**
 * English pluralization for single-word note names.
 *
 * Strategy: irregulars → uncountable → suffix rules (most specific first)
 * → default +s. The "already plural" check only matches clear plural
 * endings (-es, -ies, -ves, -sse, -zze) to avoid false positives on
 * words like "bus", "gas", "yes" which are singular.
 */

const IRREGULARS: Record<string, string> = {
  child: "children",
  person: "people",
  man: "men",
  woman: "women",
  foot: "feet",
  tooth: "teeth",
  goose: "geese",
  mouse: "mice",
  ox: "oxen",
  die: "dice",
  penny: "pence",
  analysis: "analyses",
  basis: "bases",
  crisis: "crises",
  thesis: "theses",
  axis: "axes",
  diagnosis: "diagnoses",
  parenthesis: "parentheses",
  synopsis: "synopses",
  datum: "data",
  medium: "media",
  criterion: "criteria",
  phenomenon: "phenomena",
  cactus: "cacti",
  focus: "foci",
  fungus: "fungi",
  nucleus: "nuclei",
  syllabus: "syllabi",
  alumnus: "alumni",
  matrix: "matrices",
  index: "indices",
  appendix: "appendices",
  vertex: "vertices",
  vortex: "vortices",
  helix: "helices",
  codex: "codices",
};

const O_PLAIN_S: Record<string, true> = {
  piano: true,
  photo: true,
  pro: true,
  kilo: true,
  memo: true,
  auto: true,
  radio: true,
  studio: true,
  video: true,
  audio: true,
  portfolio: true,
  solo: true,
  duo: true,
  trio: true,
  quartet: true,
  quintet: true,
  zero: true,
  zoo: true,
  kangaroo: true,
  emu: true,
  menu: true,
  tattoo: true,
  igloo: true,
  bamboo: true,
  taboo: true,
  cujo: true,
  halo: true,
  tornado: true,
  volcano: true,
  mosquito: true,
  avocado: true,
  mango: true,
  echo: true,
  torpedo: true,
  commando: true,
  libido: true,
  cargo: true,
  cactus: true,
};

const UNCOUNTABLE: Record<string, true> = {
  information: true,
  advice: true,
  knowledge: true,
  research: true,
  software: true,
  hardware: true,
  money: true,
  news: true,
  mathematics: true,
  physics: true,
  economics: true,
  politics: true,
  statistics: true,
  measles: true,
  mumps: true,
  rabies: true,
  species: true,
  series: true,
  means: true,
  headquarters: true,
  crossroads: true,
};

/** Ordered rules: each is a (test, transform) pair. */
const RULES: Array<[(word: string) => boolean, (word: string) => string]> = [
  // -ch, -sh, -s, -x, -z  →  +es  (churches, brushes, buses, boxes, buzzes)
  [
    (w) => /(ch|sh|s|x|z)$/i.test(w),
    (w) => w + "es",
  ],
  // -f / -fe  →  -ves  (knife → knives, life → lives, wife → wives)
  [
    (w) => /fe?$/i.test(w),
    (w) => w.replace(/fe?$/i, "ves"),
  ],
  // consonant + y  →  -ies  (city → cities)
  [
    (w) => /[^aeiou]y$/i.test(w),
    (w) => w.replace(/y$/i, "ies"),
  ],
  // consonant + o  →  +es  (tomato → tomatoes, hero → heroes, potato → potatoes)
  // exceptions (piano, photo, etc.) handled below.
  [
    (w) => /[^aeiou]o$/i.test(w),
    (w) => w + "es",
  ],
  // default
  [
    () => true,
    (w) => w + "s",
  ],
];

/** Returns true if the word already looks like a plural form. */
function isAlreadyPlural(word: string): boolean {
  // Clear plural endings: -ches, -shes, -ses, -xes, -zes, -ies, -ves, -sse, -zze
  // Also common agent noun plurals: -ers, -ors, -ars, -irs, -urs
  return /((ch|sh|s|x|z)es|[^aeiou]ies|[^aeiou]ves|sse|zze|[aeiou]rs)$/i.test(word);
}

export function pluralize(word: string): string {
  if (word.length === 0) {
    return word;
  }

  const lower = word.toLowerCase();
  const irr = IRREGULARS[lower];
  if (irr !== undefined) {
    return matchCase(word, irr);
  }

  if (isAlreadyPlural(word)) {
    return word;
  }

  if (lower in UNCOUNTABLE) {
    return word;
  }

  for (const [test, transform] of RULES) {
    if (test(word)) {
      let result = transform(word);
      // -o rule exception: piano, photo, etc. take plain -s.
      if (result === word + "es" && /[^aeiou]o$/i.test(word) && lower in O_PLAIN_S) {
        result = word + "s";
      }
      return result;
    }
  }

  return word + "s";
}

function matchCase(source: string, target: string): string {
  if (source === source.toUpperCase()) {
    return target.toUpperCase();
  }
  if (source[0] === source[0].toUpperCase() && source.slice(1) === source.slice(1).toLowerCase()) {
    return target[0].toUpperCase() + target.slice(1);
  }
  return target;
}
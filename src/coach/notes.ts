import type { Area, CoachNote, Heard } from './types';

/*
  "Tell your coach": plain word matching, no AI. Each part of a sentence is read on its own, so
  "serve was great but backhand was bad" gives one good and one weak area.
*/

const AREAS: [Area, RegExp][] = [
  ['forehand', /\b(fore ?hands?|fh)\b/],
  ['backhand', /\b(back ?hands?|bh)\b/],
  ['return', /\b(returns?|returning|receiv\w*|their serves?|his serves?|her serves?|opponent'?s serves?|read(ing)? (the )?(spin|serves?))\b/],
  ['serve', /\b(serves?|serving|services?)\b/],
  ['push', /\b(push\w*|short game|short balls?)\b/],
  ['topspin', /\b(top ?spins?|loops?|looping|back ?spins?|attack\w*|smash\w*)\b/],
  ['block', /\b(block\w*|defen[cs]e|defend\w*)\b/],
  ['footwork', /\b(foot ?work|feet|legs?|steps?|mov(e|ing|ement)|slow to the ball)\b/],
  ['match', /\b(match(es)?|games?|points?|nerv\w*|tournament|league)\b/],
];

const NOT = /\b(not|no|never|didn'?t|don'?t|wasn'?t|isn'?t|weren'?t|couldn'?t|can'?t|cannot|won'?t)\b/;
const GOOD = /\b(good|great|better|well|nice|excellent|perfect|best|strong|improv\w+|love[ds]?|liked?|fine|ok|okay|solid|worked|won)\b/;
const BAD = /\b(bad|worse|worst|weak|poor|terrible|awful|trouble|problems?|struggl\w*|miss(ed|ing|es)?|mistakes?|errors?|hard|difficult|hate[ds]?|lost|lose|losing|fail\w*|needs? work|more|practi[cs]e|work on|help|slow|late|net)\b/;
const EASY = /\b(too|very|so|really|was|is|all|quite|not) (easy|simple|slow for me|boring)\b|^easy\b|\bbored\b|\bboring\b/;
const HARD = /\b(too|very|so|really|was|is|all|quite) (hard|difficult|much|fast|complicated|heavy)\b|^(hard|difficult)\b/;
const SKIPPED = /\b(didn'?t|did not|couldn'?t|could not|no|not) (train|training|trained|play|practi[cs]e|go|have time|time)\b|\bskipp?ed\b|\bmissed (it|training|the lesson|today)\b|\bwas (sick|ill|away)\b|\bcancell?ed\b/;
const PAIN = /\b(hurts?|hurting|pain\w*|injur\w*|sore|ache[sd]?|aching)\b/;

export function hear(raw: string): Heard {
  const text = raw.toLowerCase().replace(/[’`]/g, "'");
  const out: Heard = { weak: [], good: [] };
  if (PAIN.test(text)) out.pain = true;
  if (SKIPPED.test(text)) out.skipped = true;
  for (const clause of text.split(/[.,;!?\n]|\bbut\b|\band\b|\bthen\b|\balthough\b|\bhowever\b/)) {
    const c = clause.trim();
    if (!c) continue;
    let rest = c;
    const areas: Area[] = [];
    for (const [area, re] of AREAS)
      if (re.test(rest)) {
        areas.push(area);
        rest = rest.replace(new RegExp(re.source, 'g'), ' ');
      }
    const negated = NOT.test(c);
    const good = GOOD.test(c) && !negated;
    const notBad = negated && /\b(bad|hard|difficult|problems?|trouble|mistakes?|miss(ed)?)\b/.test(c) && !GOOD.test(c);
    const bad = !notBad && (BAD.test(rest) || (negated && (GOOD.test(c) || areas.length > 0)));
    if (!areas.length) {
      if (EASY.test(c) && !negated) out.pace = 'easy';
      else if ((HARD.test(c) && !negated) || (EASY.test(c) && negated)) out.pace = 'hard';
      continue;
    }
    // pain in the arm or legs is not a wish for more practice
    if (PAIN.test(c)) continue;
    const list = bad && !good ? out.weak : good || notBad ? out.good : out.weak;
    for (const a of areas) if (!list.includes(a)) list.push(a);
  }
  // a skipped lesson was neither easy nor hard
  if (out.skipped) delete out.pace;
  out.good = out.good.filter((a) => !out.weak.includes(a));
  return out;
}

export function understood(h: Heard): boolean {
  return !!(h.pace || h.skipped || h.pain || h.weak.length || h.good.length);
}

/** How many of the next lessons get an extra part for something that went badly. */
export const EXTRA_LESSONS = 2;

/** What the next lesson should add: newest wish first, each one for two lessons. */
export function wishes(notes: CoachNote[], lessonDates: string[]): Area[] {
  const out: Area[] = [];
  for (const n of [...notes].reverse()) {
    const after = lessonDates.filter((d) => d > (n.lessonDate ?? n.date)).length;
    // several weak areas in one note take turns
    n.heard.weak.forEach((a, i) => {
      if (after >= i * EXTRA_LESSONS && after < (i + 1) * EXTRA_LESSONS && !out.includes(a)) out.push(a);
    });
  }
  return out;
}

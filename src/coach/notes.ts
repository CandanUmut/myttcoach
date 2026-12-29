import type { Area, CoachNote, Heard } from './types';

/*
  "Tell your coach": plain word matching, no AI. Each part of a sentence is read on its own, so
  "serve was great but backhand was bad" gives one good and one weak area.
*/

const AREAS: [Area, RegExp][] = [
  ['forehand', /\b(fore ?hands?|fh)\b/],
  ['backhand', /\b(back ?hands?|bh)\b/],
  ['return', /\b(returns?|returning|receiv\w*|(their|his|her) serves?|opponent'?s serves?|read(ing)? (the )?(spin|serves?))\b/],
  ['serve', /\b(serves?|serving|services?)\b/],
  ['push', /\b(push\w*|short game|short balls?)\b/],
  ['smash', /\bsmash\w*\b/],
  ['flick', /\b(flick\w*|banana)\b/],
  ['topspin', /\b(top ?spins?|loops?|looping|back ?spins?|attack\w*)\b/],
  ['block', /\b(block\w*|defen[cs]e|defend\w*)\b/],
  ['footwork', /\b(foot ?work|feet|legs?|steps?|mov(e|ing|ement)|slow to the ball)\b/],
  ['match', /\b(match(es)?|games?|points?|nerv\w*|tournament|league)\b/],
];

const NOT = /\b(not|no|never|didn'?t|don'?t|wasn'?t|isn'?t|weren'?t|couldn'?t|can'?t|cannot|won'?t)\b/;
const GOOD = /\b(good|great|better|well|nice|excellent|perfect|best|strong|improv\w+|love[ds]?|liked?|fine|ok|okay|solid|worked|won|happy|fun|easy)\b/;
const BAD = /\b(bad|worse|worst|weak|poor|terrible|awful|trouble|problems?|struggl\w*|miss(ed|ing|es)?|mistakes?|errors?|hard|difficult|hate[ds]?|lost|lose|losing|fail\w*|needs? work|more|practi[cs]e|learn|work on|help|slow|late|net)\b/;
const EASY = /\b(to+|very|so|really|was|is|all|quite|not|way) (easy|simple|slow for me|boring)\b|^easy\b|\bbored\b|\bboring\b/;
const HARD = /\b(to+|very|so|really|was|is|all|quite|way) (hard|difficult|much|fast|complicated|heavy)\b|^(hard|difficult)\b|\b(can'?t|can ?not|could ?n'?t|could not) (do|hit|make|keep|get|follow)\b|\bimpossible\b/;
// "make it harder please", "I want easier lessons"
const HARDER = /\b(want|make|please|need|give|more|like)\b.*\b(harder|more difficult)\b|\bharder,? please\b/;
const EASIER = /\b(want|make|please|need|give|more|like)\b.*\beasier\b|\beasier,? please\b/;
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const DAY = new RegExp(`\\b(${DAYS.join('|')}|yesterday)\\b`);
const D = `(?:${DAYS.join('|')}|yesterday)`;
// "skipped the last drill" and "no time for the game" are not a missed day
const MISSED = new RegExp(
  [
    `\\b(did ?n'?t|did not|could ?n'?t|could not) (train|play|practi[cs]e|go|come|do (it|anything|the lesson|the training))\\b(?! (the|my|our|any|with|well|good)\\b)`,
    `\\bnot trained\\b|^no (training|train)\\b`,
    `\\b(had no|did ?n'?t have|did not have|not had) (any |enough )?time\\b(?! (for|to)\\b)`,
    `\\b(skipped|missed) (it|today|training|practi[cs]e|the (lesson|training|day)|this (lesson|training|day)|(on )?${D})\\b`,
    `^(i |we )*(was |were )?(sick|ill|away)\\b`,
    `\\bwas cancell?ed\\b`,
  ].join('|'),
);
// a day that comes, or a sentence that can mean both: never change the past for it
const AWAY = new RegExp(`\\b(no|not have|n'?t have|not) (any |enough )?time\\b(?! (for|to)\\b)|\\b(skip|miss|cancel)\\b|\\b(not|no|can'?t|cannot|won'?t|n'?t) (train\\w*|play|come|practi[cs]e)\\b`);
const FUTURE = new RegExp(`\\b(will|won'?t|next (week|month|time|${D})|tomorrow|until|till|going to|gonna|cannot|can'?t)\\b`);
export const aboutFuture = (text: string) => FUTURE.test(text.toLowerCase().replace(/[’`]/g, "'"));
const PAIN = /\b(hurts?|hurting|pain\w*|injur\w*|sore|ache[sd]?|aching)\b/;
const NO_PAIN = /\b(no|not|without|n't) (any |more |much )?(pain\w*|hurt\w*|sore)\b/;
const SETUP = /\b(partner|friend)\b.*\b(did ?n'?t|does ?n'?t|not|can'?t|won'?t) come\b|\bpartner\b.*\b(holidays?|away|sick|ill|gone|vacation|not here|can'?t come|is not|isn'?t)\b|\b(holidays?|vacation)\b|\b(alone|no partner|without (a )?partner|new partner|robot)\b|\bonly (had |have )?\d+ ?min/;

export function hear(raw: string): Heard {
  const text = raw.toLowerCase().replace(/[’`]/g, "'");
  const out: Heard = { weak: [], good: [] };
  if (PAIN.test(text) && !NO_PAIN.test(text)) out.pain = true;
  if (SETUP.test(text)) out.setup = true;
  const trained = /\b(we|i) (trained|practi[cs]ed|played|did (it|most|half))\b/.test(text);
  const day = DAY.exec(text)?.[1];
  if (!trained && !out.setup) {
    if (MISSED.test(text) && !FUTURE.test(text)) {
      out.skipped = true;
      if (day) out.day = DAYS.indexOf(day); // -1 = yesterday
    } else if (AWAY.test(text) && (day || FUTURE.test(text))) out.away = day ? DAYS.indexOf(day) : -1;
    else if (AWAY.test(text)) out.skipped = true; // "no time": about this lesson
  }
  let easy = false;
  let hard = false;
  for (const clause of text.split(/[.,;:!?\n]|\bbut\b|\band\b|\bthen\b|\balthough\b|\bhowever\b|\bbecause\b/)) {
    const c = clause.trim();
    if (!c || PAIN.test(c)) continue; // pain in the arm or legs is not a wish for more practice
    if (/\bfor (my|the|our) (partner|friend|son|daughter|kid)\b|\bmy (partner|friend)'?s?\b/.test(c)) continue; // about someone else
    if (/\bskipp?ed\b/.test(c)) continue;
    let rest = c;
    const areas: Area[] = [];
    for (const [area, re] of AREAS)
      if (re.test(rest)) {
        areas.push(area);
        rest = rest.replace(new RegExp(re.source, 'g'), ' ');
      }
    const negated = NOT.test(c);
    const good = GOOD.test(c) && !negated;
    if (/\btime\b/.test(c) && negated) continue;
    if (!areas.length) {
      if (EASIER.test(c)) hard = true;
      else if (HARDER.test(c)) easy = true;
      else if (EASY.test(c) && !negated) easy = true;
      else if ((HARD.test(c) && !(negated && !/\b(can|could)/.test(c))) || (EASY.test(c) && negated)) hard = true;
      else if (good || /\b\d+ (in a row|out of)\b/.test(c)) out.fine = true;
      continue;
    }
    const notBad = negated && /\b(bad|hard|difficult|problems?|trouble|mistakes?|miss(ed)?)\b/.test(c) && !GOOD.test(c);
    const bad = !notBad && (BAD.test(rest) || negated);
    // "we played games" is no wish
    if (!bad && !good && !notBad && c.split(' ').length > 2) continue;
    const list = bad && !good ? out.weak : good || notBad ? out.good : out.weak;
    for (const a of areas) if (!list.includes(a)) list.push(a);
  }
  if (easy && hard) out.mixed = true;
  else if (easy || hard) {
    out.pace = easy ? 'easy' : 'hard';
    if (day && !FUTURE.test(text)) out.day = DAYS.indexOf(day); // "Monday was too hard"
  }
  // a missed lesson was neither easy nor hard
  if (out.skipped || out.away !== undefined) {
    delete out.mixed;
    delete out.pace;
    delete out.fine;
    out.weak = [];
    out.good = [];
  }
  if (out.pace || out.good.length || out.weak.length || out.pain) delete out.fine;
  out.good = out.good.filter((a) => !out.weak.includes(a));
  return out;
}

export function understood(h: Heard): boolean {
  return !!(h.pace || h.skipped || h.pain || h.fine || h.setup || h.mixed || h.away !== undefined || h.weak.length || h.good.length);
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

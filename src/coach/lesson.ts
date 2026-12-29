import { partTitles as P } from '../strings/en';
import type { Area, CoachNote, CoachProfile, Course, Given, Lesson, LessonKey, LessonPart, Minutes, Topic, Track, With } from './types';
import { wishes } from './notes';

/*
  Which lesson comes next, and what is in it.

  Beginners follow the course in order: 10 topics, 3 lessons each (learn it, make it steady, use it).
  After that, and for everyone else, three kinds of day take turns: attack, serve and return,
  movement and matches. Each topic comes back once, first with balls you know, then with balls you don't.
*/

const ROTATION: Track[] = ['attack', 'serve', 'move'];

export function pool(course: Course, track: Track, level: number): Topic[] {
  if (track === 'course') return course.beginner;
  const L = Math.max(2, level);
  const mine = course[track].filter((t) => !t.levels || (L >= t.levels[0] && L <= t.levels[1]));
  if (L < 3) return mine;
  // a stronger player gets a basic topic and an advanced one in turn, not all the basics first
  const hard = mine.filter((t) => (t.levels?.[0] ?? 2) >= 3).sort((a, b) => (L >= 4 && track === 'attack' ? (b.levels?.[0] ?? 2) - (a.levels?.[0] ?? 2) : 0));
  const basic = mine.filter((t) => !hard.includes(t));
  const out: Topic[] = [];
  for (let i = 0; i < Math.max(hard.length, basic.length); i++) out.push(...[basic[i], hard[i]].filter((t): t is Topic => !!t));
  return out;
}

export function topicOf(course: Course, id: string): Topic | undefined {
  return [...course.beginner, ...course.attack, ...course.serve, ...course.move].find((t) => t.id === id);
}

function paceAfter(notes: CoachNote[], date: string): 'easy' | 'hard' | undefined {
  return notes.filter((n) => n.lessonDate === date && n.heard.pace).pop()?.heard.pace;
}

/** The next place in the course. Lessons marked "didn't train" don't count. */
export function nextKey(course: Course, p: CoachProfile, given: Given[], notes: CoachNote[]): LessonKey {
  const real = given.filter((g) => !g.skipped);
  const steps = (track: Track) => (track === 'course' ? 3 : 2);
  const follow = (last: Given): LessonKey | null => {
    const { track, topicId, step } = last.lesson;
    const pace = paceAfter(notes, last.date);
    if (pace === 'hard') return { track, topicId, step };
    if (pace === 'easy' || step >= steps(track)) return null; // on to the next topic
    return { track, topicId, step: step + 1 };
  };

  if (p.level === 1) {
    const mine = real.filter((g) => g.lesson.track === 'course');
    const last = mine[mine.length - 1];
    if (!last) return { track: 'course', topicId: course.beginner[0]!.id, step: 1 };
    const same = follow(last);
    if (same) return same;
    const i = course.beginner.findIndex((t) => t.id === last.lesson.topicId);
    const next = course.beginner[i + 1];
    if (next) return { track: 'course', topicId: next.id, step: 1 };
    // the course is finished: go on with the three days
  }

  const turns = real.filter((g) => g.lesson.track !== 'course');
  const lastTurn = turns[turns.length - 1];
  const track = lastTurn ? ROTATION[(ROTATION.indexOf(lastTurn.lesson.track) + 1) % 3]! : ROTATION[0]!;
  const mine = turns.filter((g) => g.lesson.track === track);
  const topics = pool(course, track, p.level);
  const last = mine[mine.length - 1];
  if (last && topics.some((t) => t.id === last.lesson.topicId)) {
    const same = follow(last);
    if (same) return same;
  }
  // the topic that waited longest; new topics first, in course order
  const lastSeen = (id: string) => mine.map((g) => g.lesson.topicId).lastIndexOf(id);
  const next = [...topics].sort((a, b) => lastSeen(a.id) - lastSeen(b.id) || topics.indexOf(a) - topics.indexOf(b))[0]!;
  return { track, topicId: next.id, step: 1 };
}

/* ---------- minutes ---------- */

type Slot = 'warmup' | 'rally' | 'main1' | 'main2' | 'serve' | 'game' | 'cooldown';
const TIMES: Record<Minutes, Record<Slot, number>> = {
  20: { warmup: 2, rally: 3, main1: 8, main2: 0, serve: 0, game: 6, cooldown: 1 },
  30: { warmup: 3, rally: 4, main1: 8, main2: 7, serve: 0, game: 6, cooldown: 2 },
  45: { warmup: 4, rally: 6, main1: 10, main2: 10, serve: 5, game: 8, cooldown: 2 },
  60: { warmup: 5, rally: 8, main1: 12, main2: 12, serve: 8, game: 12, cooldown: 3 },
  90: { warmup: 6, rally: 10, main1: 18, main2: 18, serve: 12, game: 22, cooldown: 4 },
};

/* ---------- one lesson ---------- */

const turn = <T,>(list: T[], n: number): T => list[((n % list.length) + list.length) % list.length]!;

export function buildLesson(course: Course, p: CoachProfile, key: LessonKey, n: number, opts: { extra?: Area; review?: string } = {}): Lesson {
  const topic = topicOf(course, key.topicId)!;
  const X = course.parts;
  const w = p.with;
  const t = { ...TIMES[p.minutes] };
  const isCourse = key.track === 'course';
  const last = key.step >= (isCourse ? 3 : 2);
  const servesToday = topic.kind === 'serve' || (key.track === 'serve' && ['serve', 'return'].includes(topic.short) && topic.move.startsWith('serve-'));
  const wantsExtra = !!opts.extra && !isSame(opts.extra, topic);

  // a beginner has not learned to serve before topic 4, and has no backhand in topic 1
  const at = isCourse ? course.beginner.indexOf(topic) : 99;
  const noServeYet = at < course.beginner.findIndex((x) => x.kind === 'serve');
  // a lesson about serves needs no other serve part
  if ((servesToday || noServeYet) && !wantsExtra) {
    t.main1 += Math.ceil(t.serve / 2);
    t.main2 += Math.floor(t.serve / 2);
    t.serve = 0;
  }
  // short lessons have no free part: the extra takes half of the second drill
  if (wantsExtra && t.serve === 0) {
    const from = t.main2 ? 'main2' : 'main1';
    const m = Math.floor(t[from] / 2);
    t[from] -= m;
    t.serve = m;
  }

  const parts: LessonPart[] = [];
  parts.push({ kind: 'warmup', minutes: t.warmup, title: P.warmup, do: turn(X.warmup, n) });
  const first = at === 0 && key.step === 1;
  const early = at === 0 || (at === 1 && key.step === 1);
  const rally = w !== 'partner' ? turn(X.rally[w], n) : first ? X.first : early ? turn(X.early, n) : turn(X.rally.partner, n);
  parts.push({ kind: 'rally', minutes: t.rally, title: w === 'partner' && !first ? P.rally : P.touch, do: rally, ...(opts.review ? { review: opts.review } : {}) });

  const slots: ('a' | 'b' | 'c')[] = isCourse ? [['a', 'b'], ['b', 'c'], ['c']][key.step - 1]! as never : key.step === 1 ? ['a', 'b'] : ['b', 'c'];
  // without a partner, one long drill gets boring: keep two
  if (slots.length === 1 && w !== 'partner') slots.unshift('b');
  if (slots.length === 1) {
    // the last lesson of a topic is mostly games
    t.game += Math.floor(t.main2 / 2);
    t.main1 += Math.ceil(t.main2 / 2);
    t.main2 = 0;
  } else if (!t.main2 && last) slots.shift(); // very short lesson: only the harder drill

  slots.forEach((s, i) => {
    const minutes = i === 0 ? t.main1 : t.main2;
    if (!minutes) return;
    const kind: LessonPart['kind'] = s === 'a' && isCourse ? 'learn' : s === 'c' ? 'random' : 'drill';
    const title = s === 'c' && (w === 'alone' || w === 'none') ? P.use : isCourse ? P.course[s] : P.drills[s];
    parts.push({ kind, minutes, title, ...drillText(course, topic, s, w, minutes, n), ...(i === 0 ? { move: topic.move } : {}) });
  });

  if (t.serve > 0) {
    if (wantsExtra) {
      const e = X.extra[opts.extra!];
      parts.push({ kind: 'extra', minutes: t.serve, title: e.title, do: w === 'partner' ? e.partner : w === 'robot' ? e.robot : e.solo });
    } else {
      const list = w === 'none' ? X.serve.none : p.level === 1 ? X.serve['1'] : X.serve['2'];
      parts.push({ kind: 'serve', minutes: t.serve, title: P.serve, do: turn(list, n) });
    }
  }

  parts.push({ kind: 'game', minutes: t.game, title: w === 'none' ? P.body : P.game, do: gameText(course, topic, key, w, last, t.game, n) });
  parts.push({ kind: 'cooldown', minutes: t.cooldown, title: P.cooldown, do: turn(X.cooldown, n) });

  return { ...key, title: topic.title, think: topic.think, move: topic.move, fix: topic.fix, parts, minutes: parts.reduce((a, x) => a + x.minutes, 0) };
}

function isSame(area: Area, topic: Topic): boolean {
  return topic.short.includes(area) || (area === 'serve' && topic.id.startsWith('s-') && topic.short === 'serve');
}

function drillText(course: Course, topic: Topic, s: 'a' | 'b' | 'c', w: With, minutes: number, n: number): Pick<LessonPart, 'do' | 'goal' | 'path' | 'swapAfter'> {
  const X = course.parts;
  const part = topic[s];
  const isServe = topic.move.startsWith('serve-');
  if (w === 'partner') {
    const out: Pick<LessonPart, 'do' | 'goal' | 'path' | 'swapAfter'> = { do: part.do, goal: part.goal, path: part.path };
    if (!part.both && minutes >= 6) out.swapAfter = Math.round(minutes / 2);
    return out;
  }
  if (w === 'robot') {
    if (isServe) return { do: s === 'a' ? topic.ra ?? topic.sa : s === 'b' ? topic.rb ?? turn(X.aloneServe, n) : turn(X.robotRandom, n) };
    if (s === 'c') return { do: turn(X.robotRandom, n) };
    return { do: (s === 'a' ? topic.ra : topic.rb) ?? topic.sa };
  }
  if (w === 'alone') {
    if (isServe) return { do: s === 'a' ? rounds(topic.sa, minutes) : turn(X.aloneServe, n + (s === 'c' ? 1 : 0)) };
    if (s === 'a') return { do: topic.wall ? `${rounds(topic.sa, minutes / 2)} ${topic.wall}` : rounds(topic.sa, minutes) };
  }
  return { do: s === 'c' ? turn(X.headPoints, n) : rounds(s === 'a' ? topic.sa : topic.sb, minutes) };
}

/** "Do 3 rounds of 10" fits a short part. A longer part gets more rounds, about one every 90 seconds with rest. */
function rounds(text: string, minutes: number): string {
  return text.replace(/Do (\d+) rounds/, (_, r) => `Do ${Math.min(10, Math.max(Number(r), Math.round(minutes / 1.5)))} rounds`);
}

function gameText(course: Course, topic: Topic, key: LessonKey, w: With, last: boolean, minutes: number, n: number): string {
  const X = course.parts;
  if (w === 'robot') return turn(X.robotGame, n);
  if (w === 'alone') return turn(X.aloneGame, n);
  if (w === 'none') return turn(X.noneGame, n).replace('{n}', String(Math.min(6, Math.max(2, Math.round(minutes / 2)))));
  if (last) return topic.match ?? `${X.count.match} ${P.doublePoint(topic.short)}`;
  if (key.track === 'course' && key.step === 1) return topic.kind === 'serve' ? topic.game : X.count.partner;
  return topic.game;
}

/* ---------- the calendar ---------- */

export function addDays(s: string, n: number): string {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(Date.UTC(y!, m! - 1, d! + n)).toISOString().slice(0, 10);
}

export function weekday(s: string): number {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(Date.UTC(y!, m! - 1, d!)).getUTCDay();
}

export function isTrainingDay(p: CoachProfile, date: string): boolean {
  return p.days.includes(weekday(date));
}

/** The lesson for a date, given everything shown before it. */
export function lessonFor(course: Course, p: CoachProfile, given: Given[], notes: CoachNote[], date: string): Lesson {
  const before = given.filter((g) => g.date < date);
  const real = before.filter((g) => !g.skipped);
  const key = nextKey(course, p, before, notes);
  const prev = real[real.length - 1];
  const review = prev && prev.lesson.topicId !== key.topicId ? prev.lesson.title : undefined;
  const extra = wishes(notes, real.map((g) => g.date))[0];
  return buildLesson(course, p, key, real.length, { extra, review });
}

/** The next lessons, as the plan stands today. Nothing is saved. */
export function upcoming(course: Course, p: CoachProfile, given: Given[], notes: CoachNote[], from: string, count: number): Given[] {
  const out: Given[] = [];
  if (!p.days.length) return out;
  let list = given.filter((g) => g.date < from);
  for (let d = from; out.length < count; d = addDays(d, 1)) {
    if (!isTrainingDay(p, d)) continue;
    const g: Given = { date: d, lesson: lessonFor(course, p, list, notes, d), with: p.with };
    out.push(g);
    list = [...list, g];
  }
  return out;
}

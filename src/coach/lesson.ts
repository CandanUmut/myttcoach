import { partTitles as P } from '../strings/en';
import type { Area, CoachNote, CoachProfile, Course, Given, Lesson, LessonKey, LessonPart, Minutes, Topic, Track, With } from './types';
import { wishes } from './notes';

/*
  Which lesson comes next, and what is in it.

  Level 1: the 10 beginner topics in order, 3 lessons each (learn it, make it steady, use it).
  Level 2: the same course from the serve on, 2 lessons each.
  After that, and for levels 3 and 4: three kinds of day take turns (attack, serve and return, movement),
  2 lessons per topic. Level 4 starts where level 3 ends: with the ball you don't know, then at match speed.
*/

const ROTATION: Track[] = ['attack', 'serve', 'move'];

/** The course topics for a level: a player who can rally starts with the serve. */
export function courseTopics(course: Course, level: number): Topic[] {
  return level === 1 ? course.beginner : level === 2 ? course.beginner.slice(firstServe(course)) : [];
}

const firstServe = (course: Course) => course.beginner.findIndex((t) => t.kind === 'serve');

export function pool(course: Course, track: Track, level: number): Topic[] {
  if (track === 'course') return courseTopics(course, level);
  const L = Math.max(2, level);
  const mine = course[track].filter((t) => !t.levels || (L >= t.levels[0] && L <= t.levels[1]));
  if (L < 3) return mine;
  // a stronger player gets a basic topic and an advanced one in turn, not all the basics first
  const low = (t: Topic) => t.levels?.[0] ?? 2;
  const hard = mine.filter((t) => low(t) >= 3).sort((a, b) => (L >= 4 && track === 'attack' ? low(b) - low(a) : 0));
  const basic = mine.filter((t) => low(t) < 3);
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
  /** The same topic again or its next lesson; null = go to the next topic. */
  const follow = (last: Given, of: number): LessonKey | null => {
    const { track, topicId, step } = last.lesson;
    const pace = paceAfter(notes, last.date);
    if (pace === 'hard') return { track, topicId, step: Math.min(step, of), of, ...round(last.lesson.round) };
    const next = step + (pace === 'easy' ? 2 : 1);
    return next <= of ? { track, topicId, step: next, of, ...round(last.lesson.round) } : null;
  };

  const topics = courseTopics(course, p.level);
  if (topics.length) {
    const of = p.level === 1 ? 3 : 2;
    const mine = real.filter((g) => g.lesson.track === 'course');
    const last = mine[mine.length - 1];
    const at = last ? course.beginner.findIndex((t) => t.id === last.lesson.topicId) : -1;
    if (last && topics.includes(course.beginner[at]!)) {
      const same = follow(last, of);
      if (same) return same;
    }
    const next = topics.find((t) => course.beginner.indexOf(t) > at);
    if (next) return { track: 'course', topicId: next.id, step: 1, of };
    // the course is finished: go on with the three days
  }

  const of = 2;
  const turns = real.filter((g) => g.lesson.track !== 'course');
  const lastTurn = turns[turns.length - 1];
  const track = lastTurn ? ROTATION[(ROTATION.indexOf(lastTurn.lesson.track) + 1) % 3]! : ROTATION[0]!;
  const mine = turns.filter((g) => g.lesson.track === track);
  // the topics grow with the player: after all topics of level 2 come those of level 3
  let list = pool(course, track, p.level);
  const last = mine[mine.length - 1];
  if (last) {
    const same = follow(last, of);
    if (same) return same;
  }
  const lastSeen = (id: string) => mine.map((g) => g.lesson.topicId).lastIndexOf(id);
  if (p.level <= 2 && list.every((t) => lastSeen(t.id) >= 0)) list = pool(course, track, 3);
  // the topic that waited longest; new topics first, in course order
  const next = [...list].sort((a, b) => lastSeen(a.id) - lastSeen(b.id) || list.indexOf(a) - list.indexOf(b))[0]!;
  const before = mine[lastSeen(next.id)];
  return { track, topicId: next.id, step: 1, of, ...round(before ? (before.lesson.round ?? 0) + 1 : 0) };
}

const round = (n = 0) => (n > 0 ? { round: n } : {});

/* ---------- minutes ---------- */

type Slot = 'warmup' | 'rally' | 'main1' | 'main2' | 'main3' | 'serve' | 'game' | 'cooldown';
const TIMES: Record<Minutes, Record<Slot, number>> = {
  20: { warmup: 2, rally: 3, main1: 8, main2: 0, main3: 0, serve: 0, game: 6, cooldown: 1 },
  30: { warmup: 3, rally: 4, main1: 8, main2: 7, main3: 0, serve: 0, game: 6, cooldown: 2 },
  45: { warmup: 4, rally: 6, main1: 10, main2: 10, main3: 0, serve: 5, game: 8, cooldown: 2 },
  60: { warmup: 5, rally: 8, main1: 12, main2: 12, main3: 0, serve: 8, game: 12, cooldown: 3 },
  90: { warmup: 6, rally: 10, main1: 14, main2: 14, main3: 12, serve: 10, game: 20, cooldown: 4 },
};

type Drill = 'a' | 'b' | 'c' | 'd';

function drillsOf(key: LessonKey, level: number, topic: Topic, minutes: number, w: With): Drill[] {
  // a strong player, or the second time: start with the harder drills
  const strong = key.track !== 'course' && w === 'partner' && !!topic.up && (level >= 4 || !!key.round);
  let list: Drill[];
  if (key.track === 'course') {
    if (key.of === 3) list = key.step === 1 ? ['a', 'b'] : key.step === 2 ? ['b', 'c'] : ['c'];
    else list = key.step === 1 ? ['a', 'b'] : ['c'];
    // one long drill gets boring: repeat the last one first
    if (list.length === 1 && (w !== 'partner' || minutes >= 45)) list = ['b', 'c'];
  } else if (w !== 'partner' && key.round) list = ['b', 'c'];
  else if (strong) list = key.step === 1 ? (level >= 4 && key.round ? ['b', 'd'] : ['b', 'c']) : ['c', 'd'];
  else list = key.step === 1 ? ['a', 'b'] : ['b', 'c'];
  if (minutes === 90 && list.length === 2) list = strong ? ['b', 'c', 'd'] : ['a', 'b', 'c'];
  // very short lesson: one drill, and in the last lesson the harder one
  if (minutes === 20 && list.length === 2) list = [list[key.step >= key.of ? 1 : 0]!];
  return list;
}

/* ---------- one lesson ---------- */

const turn = <T,>(list: T[], n: number): T => list[((n % list.length) + list.length) % list.length]!;

/** The course topic that teaches an area. A beginner gets no extra part for something not learned yet. */
const LEARN: Partial<Record<Area, string>> = {
  smash: 'c-smash', flick: 'c-return',
  backhand: 'c-backhand', footwork: 'c-steps', serve: 'c-serve', push: 'c-push', topspin: 'c-topspin', block: 'c-block', return: 'c-return',
};

export function notLearnedYet(course: Course, area: Area, topicId: string): Topic | null {
  const teach = LEARN[area];
  const at = course.beginner.findIndex((t) => t.id === topicId);
  const when = course.beginner.findIndex((t) => t.id === teach);
  return at >= 0 && when > at ? course.beginner[when]! : null;
}

export function buildLesson(course: Course, p: CoachProfile, key: LessonKey, n: number, opts: { extra?: Area; review?: string } = {}): Lesson {
  const topic = topicOf(course, key.topicId)!;
  const X = course.parts;
  const w = p.with;
  const t = { ...TIMES[p.minutes] };
  const isCourse = key.track === 'course';
  const last = key.step >= key.of;
  const servesToday = topic.move.startsWith('serve-');
  const extra = opts.extra && !sameArea(opts.extra, topic) && !(isCourse && notLearnedYet(course, opts.extra, topic.id)) ? opts.extra : undefined;
  const at = isCourse ? course.beginner.indexOf(topic) : 99;
  const noServeYet = at < firstServe(course);
  const list = drillsOf(key, p.level, topic, p.minutes, w);

  // move the minutes of a missing part to the drills
  if (list.length < 3) {
    t.main1 += Math.ceil(t.main3 / 2);
    t.main2 += Math.floor(t.main3 / 2);
    t.main3 = 0;
  }
  if ((servesToday || noServeYet) && !extra) {
    // a lesson about serves needs no other serve part, and a beginner can't serve before the serve topic
    t.main1 += Math.ceil(t.serve / 2);
    t.main2 += Math.floor(t.serve / 2);
    t.serve = 0;
  }
  if (list.length === 1) {
    // the last lesson of a topic is mostly games
    t.game += Math.floor(t.main2 / 2);
    t.main1 += Math.ceil(t.main2 / 2);
    t.main2 = 0;
  }
  if (isCourse && last && w === 'partner' && t.main2) {
    // the last lesson of a topic: a short repeat, the real drill, and more time for games
    const all = t.main1 + t.main2;
    t.main1 = Math.round(all * 0.3);
    t.main2 = Math.round(all * 0.45);
    t.game += all - t.main1 - t.main2;
  }
  if (extra && t.serve === 0) {
    // short lessons have no free part: the extra takes the place of the second drill
    const from = t.main2 ? 'main2' : 'main1';
    t.serve = from === 'main2' ? t.main2 : Math.floor(t.main1 / 2);
    t[from] -= t.serve;
  }

  const parts: LessonPart[] = [];
  parts.push({ kind: 'warmup', minutes: t.warmup, title: P.warmup, do: turn(X.warmup, n) });

  const first = at === 0 && key.step === 1;
  let rally: string;
  if (w === 'partner') {
    const known = X.rally.partner.filter((r) => at > 4 || !/push/i.test(r));
    rally = first ? X.first : at === 0 || (at === 1 && key.step === 1) ? turn(X.early, n) : turn(known, n);
  } else if (w === 'robot' && (at === 0 || (at === 1 && key.step === 1))) rally = X.robotFirst[first ? 0 : 1]!;
  else rally = turn(X.rally[w === 'robot' && servesToday ? 'none' : w], n);
  const partnerRally = w === 'partner' && !first;
  parts.push({ kind: 'rally', minutes: t.rally, title: partnerRally ? P.rally : P.touch, do: rally, ...(opts.review && partnerRally && t.rally >= 6 ? { review: opts.review } : {}) });

  const used = new Set<string>(); // no drill twice in one lesson
  const mains = [t.main1, t.main2, t.main3];
  list.forEach((s, i) => {
    const minutes = mains[i]!;
    if (!minutes) return;
    const kind: LessonPart['kind'] = s === 'a' && isCourse ? 'learn' : s === 'c' || s === 'd' ? 'random' : 'drill';
    const solo = w === 'alone' || w === 'none' || (w === 'robot' && servesToday);
    const title = isCourse ? P.course[s === 'd' ? 'c' : s] : P.drill(i + 1, solo && s >= 'c' ? P.use : P.drills[s]);
    // the drill was there one lesson ago: the goal is higher now
    const again = isCourse && ((s === 'b' && key.step > 1) || (s === 'c' && key.step === key.of));
    const text = drillText(course, topic, s, w, minutes, n, key, p.level, again, used);
    used.add(text.do);
    if (i === 0 && w === 'robot' && servesToday) text.do = `${P.noRobot} ${text.do}`;
    parts.push({ kind, minutes, title, ...text, ...(i === 0 ? { move: topic.move } : {}) });
  });

  if (t.serve > 0) {
    if (extra) {
      const e = X.extra[extra];
      parts.push({ kind: 'extra', minutes: t.serve, title: e.title, do: w === 'partner' ? `${p.level >= 3 ? e.partner3 : e.partner}${extra === 'match' && noServeYet ? ` ${X.noServe}` : ''}` : w === 'robot' ? e.robot : w === 'alone' ? e.alone : e.solo });
    } else {
      parts.push({ kind: 'serve', minutes: t.serve, title: P.serve, do: turn(w === 'none' ? X.serve.none : isCourse ? X.serve['1'] : p.level < 3 ? X.serve['2'] : [...X.serve['2'], ...X.serve['3']], n) });
    }
  }

  parts.push({ kind: 'game', minutes: t.game, title: w === 'none' ? P.body : P.game, do: gameText(course, topic, key, w, last, t.game, n, noServeYet) });
  parts.push({ kind: 'cooldown', minutes: t.cooldown, title: P.cooldown, do: turn(X.cooldown, n) });

  return {
    ...key,
    title: topic.title,
    think: (w !== 'partner' && topic.thinkSolo) || topic.think,
    move: topic.move,
    fix: w === 'none' ? [] : topic.fix, // no ball over a net, so nothing to see
    parts,
    minutes: parts.reduce((a, x) => a + x.minutes, 0),
  };
}

export function sameArea(area: Area, topic: Pick<Topic, 'short' | 'id'>): boolean {
  if (area === 'serve') return topic.short === 'serve';
  if (area === 'return') return /return|flick/.test(topic.short);
  return topic.short.includes(area);
}

/** Leave out the sentences that need a partner. */
function without(text: string): string {
  return text
    .split(/(?<=[.!?])\s+/)
    .filter((s) => !/partner|return|attack|play the point/i.test(s))
    .join(' ');
}

const BALL_MOVES = /^(fh-drive|bh-drive|fh-push|bh-push|fh-loop-\w+|bh-topspin)$/;

function shotOf(course: Course, topic: Topic): string {
  if (/block/.test(topic.move)) return 'block';
  if (!/^(fh|bh)-|^(smash|short-touch|counter-loop)$/.test(topic.move)) return 'forehand';
  const name = course.moves.find((m) => m.id === topic.move)!.name.toLowerCase();
  return name.replace(/ against .*/, '');
}

type Text = Pick<LessonPart, 'do' | 'goal' | 'path' | 'swapAfter'>;

/** The next text of a list that is not in this lesson yet. */
function fresh(list: string[], n: number, used: Set<string>): string {
  for (let i = 0; i < list.length; i++) if (!used.has(turn(list, n + i))) return turn(list, n + i);
  return turn(list, n);
}

function drillText(course: Course, topic: Topic, s: Drill, w: With, minutes: number, n: number, key: LessonKey, level: number, again: boolean, used: Set<string>): Text {
  const X = course.parts;
  const isCourse = key.track === 'course';
  const isServe = topic.move.startsWith('serve-');
  // the goal grows with the level, with the second try and with every new round
  const up = (g: string | undefined) => harder(g, Math.max(0, level - 3) + (key.round ?? 0) + (again && w !== 'partner' ? 1 : 0));
  if (w === 'partner') {
    if (s === 'd') {
      const swapAfter = Math.round(minutes / 2);
      const goal = topic.upGoal ?? (/^Win/.test(topic.c.goal ?? '') ? topic.c.goal : 'Win 5 of 10 points');
      if (!key.round) return { do: topic.up!, goal: up(goal), swapAfter };
      // the second time: another drill, not only a higher goal
      const list = (key.track === 'move' ? X.upMove : X.upShot).map((x) => x.replace('{short}', topic.short));
      return { do: turn(list, pool(course, key.track, level).indexOf(topic) + key.round + key.step), goal: 'Win 5 of 10 points', swapAfter };
    }
    const part = topic[s];
    const out: Text = { do: part.do, goal: up(again ? part.goal2 ?? part.goal : part.goal), path: part.path };
    if (!part.both && minutes >= 6) out.swapAfter = Math.round(minutes / 2);
    return out;
  }
  if (isServe && w !== 'none') {
    // serving needs no partner and no robot: only a table and a box of balls
    const extra = (): Text => ({ do: fresh(X.aloneServe, n, used), goal: up('6 good serves out of 10') });
    if (s >= 'c') return extra();
    const part = topic[s as 'a' | 'b'];
    const text = without(part.do);
    if (text.split(' ').length < 6 || used.has(text)) return extra();
    const goal = part.goal && !/partner|return|point/i.test(part.goal) ? up(again ? part.goal2 ?? part.goal : part.goal) : undefined;
    return { do: text, goal, path: part.path?.filter((x) => x.includes('!')) };
  }
  if (w === 'robot') {
    if (s >= 'c') return topic.rc && !used.has(topic.rc) ? { do: topic.rc, goal: up(isCourse ? '5 in a row' : '6 out of 10 on the table') } : { do: fresh(X.robotRandom, n, used), goal: up(isCourse ? '5 in a row' : '10 in a row') };
    const text = (s === 'a' ? topic.ra : topic.rb) ?? topic.sa;
    // the first time, show the movement before the ball comes
    const learn = isCourse && s === 'a' ? `${P.noBall} ${topic.sa} ${P.thenBall} ${text}` : text;
    return { do: learn, goal: up(s === 'a' ? (isCourse ? '6 out of 10 on the table' : '7 out of 10 on the table') : isCourse ? '6 in a row' : '8 in a row') };
  }

  const shot = shotOf(course, topic);
  const dry = (text: string, m: number) => rounds(/ball|serve|video|wall/i.test(text) ? text : `${P.noBall} ${text}`, m);
  if (w === 'alone') {
    const feed = topic.move === 'smash' ? X.throwHigh : BALL_MOVES.test(topic.move) ? X.drop : null;
    if (s === 'a') return topic.wall ? { do: `${dry(topic.sa, minutes / 2)} ${topic.wall}`, goal: '10 in a row' } : { do: dry(topic.sa, minutes) };
    const move = topic.move === 'smash' ? X.throwMove : X.dropMove;
    if (feed && s === 'b') return { do: feed.replace('{shot}', shot), goal: up('6 out of 10 on the table') };
    if (feed) return { do: fresh(move, key.step, used).replace('{shot}', shot), goal: up('3 hits on the paper') };
  }
  if (s >= 'c' && isServe) return { do: fresh(X.serve.none, n, used) };
  if (s >= 'c') return { do: fresh(X.headPoints.map((x) => x.replace('{shot}', shot)), n, used) };
  return { do: dry(s === 'a' ? topic.sa : topic.sb, minutes) };
}

/** A higher goal for the same drill, `by` steps up. Against a partner of your level, winning 7 of 10 is the most we ask. */
function harder(goal: string | undefined, by: number): string | undefined {
  if (!goal || by <= 0) return goal;
  const more = (a: string, step: number, max: number) => String(Math.max(Number(a), Math.min(max, Number(a) + step * by)));
  return goal
    .replace(/^(\d+)(?= .*out of 10)/, (a) => more(a, 1, 9))
    .replace(/^(\d+)(?= in a row)/, (a) => String(Math.round(Number(a) * (1 + 0.5 * Math.min(by, 3)))))
    .replace(/^(\d+)(?= (full )?rounds)/, (a) => more(a, 2, 12))
    .replace(/^(\d+)(?= hits on)/, (a) => more(a, 2, 9))
    .replace(/^Win (\d+)(?= of (\d+))/, (_, a, b) => `Win ${more(a, 1, Math.min(Number(a) + 1, Math.round(Number(b) * 0.7)))}`);
}

/** "Do 3 rounds of 10" fits a short part. A longer part gets more rounds, about one every 90 seconds with rest. */
function rounds(text: string, minutes: number): string {
  return text.replace(/Do (\d+) rounds/, (_, r) => `Do ${Math.min(10, Math.max(Number(r), Math.round(minutes / 1.5)))} rounds`);
}

function gameText(course: Course, topic: Topic, key: LessonKey, w: With, last: boolean, minutes: number, n: number, noServeYet: boolean): string {
  const X = course.parts;
  if (w === 'robot' && key.track === 'course' && course.beginner.indexOf(topic) < 3) return turn(X.robotEarly, n);
  if (w === 'robot') return topic.move.startsWith('serve-') ? turn(X.aloneGame, n) : turn(X.robotGame, n);
  if (w === 'alone') return noServeYet ? turn(X.aloneEarly, n) : turn(X.aloneGame, n);
  if (w === 'none') return turn(X.noneGame, n).replace('{n}', String(Math.min(6, Math.max(2, Math.round(minutes / 2)))));
  let text: string;
  if (last) text = topic.match ?? `${X.count.match} ${P.doublePoint(topic.short)}`;
  else if (key.track === 'course' && key.of === 3 && key.step === 1 && topic.kind !== 'serve') return minutes >= 14 ? X.count.long : X.count.partner;
  else text = topic.game;
  if (noServeYet) text = `${text} ${X.noServe}`;
  const behind = key.round && /^(Play to 11|Play best)/.test(text) ? ` ${P.behind(Math.min(4, key.round + 1))}` : '';
  // a game to 11 takes about 5 minutes
  const best = /^Play best of \d games( to 11)?\./;
  if (best.test(text)) return text.replace(best, minutes < 10 ? P.oneGame : minutes < 18 ? P.bestOf3 : P.gamesUntil) + behind;
  return (minutes >= 14 && /^Play to 11\b/.test(text) ? `${text} ${P.newGame}` : text) + behind;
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

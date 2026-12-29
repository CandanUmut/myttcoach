import { describe, expect, it } from 'vitest';
import { course } from '../../src/content/load';
import { addDays, buildLesson, isTrainingDay, lessonFor, nextKey, upcoming, weekday } from '../../src/coach/lesson';
import { hear, understood, wishes } from '../../src/coach/notes';
import type { CoachNote, CoachProfile, Given, Level, Minutes, With } from '../../src/coach/types';

const P = (o: Partial<CoachProfile> = {}): CoachProfile => ({ level: 1, hand: 'R', with: 'partner', days: [1, 3, 5], minutes: 60, ...o });
const START = '2027-01-04'; // a Monday

function train(p: CoachProfile, days: number, opts: { notes?: Record<number, string>; miss?: (i: number) => boolean } = {}) {
  let given: Given[] = [];
  const notes: CoachNote[] = [];
  let i = 0;
  for (let d = 0; d < days; d++) {
    const date = addDays(START, d);
    if (!isTrainingDay(p, date)) continue;
    if (opts.miss?.(i++)) continue;
    given.push({ date, lesson: lessonFor(course, p, given, notes, date), with: p.with });
    const text = opts.notes?.[given.length - 1];
    if (text) {
      const heard = hear(text);
      notes.push({ id: `n${d}`, date, lessonDate: date, text, heard });
      if (heard.skipped) given = given.map((g) => (g.date === date ? { ...g, skipped: true } : g));
    }
  }
  return { given, notes };
}
const keys = (g: Given[]) => g.map((x) => `${x.lesson.topicId}/${x.lesson.step}`);

describe('lessons', () => {
  it('minutes always add up, for every topic, step, setup, length and level', () => {
    for (const minutes of [20, 30, 45, 60, 90] as Minutes[])
      for (const w of ['partner', 'robot', 'alone', 'none'] as With[])
        for (const track of ['course', 'attack', 'serve', 'move'] as const)
          for (const t of track === 'course' ? course.beginner : course[track])
            for (let step = 1; step <= (track === 'course' ? 3 : 2); step++)
              for (const extra of [undefined, 'backhand', 'serve', 'match'] as const) {
                const l = buildLesson(course, P({ minutes, with: w, level: track === 'course' ? 1 : 3 }), { track, topicId: t.id, step, of: track === 'course' ? 3 : 2 }, 7, { extra });
                const where = `${t.id}/${step} ${w} ${minutes} ${extra}`;
                expect(l.minutes, where).toBe(minutes);
                expect(l.parts.length, where).toBeGreaterThanOrEqual(5);
                expect(l.parts.length, where).toBeLessThanOrEqual(minutes === 90 ? 8 : 7);
                for (const p of l.parts) {
                  expect(p.minutes, where).toBeGreaterThan(0);
                  expect(p.do, where).toBeTruthy();
                }
                expect(l.parts.filter((p) => p.move).length, where).toBe(1);
              }
  });

  it('a beginner follows the ten topics in order, three lessons each, then goes on', () => {
    const { given } = train(P(), 7 * 14);
    const k = keys(given);
    expect(k.slice(0, 4)).toEqual(['c-forehand/1', 'c-forehand/2', 'c-forehand/3', 'c-backhand/1']);
    expect(k.slice(0, 30)).toEqual(course.beginner.flatMap((t) => [1, 2, 3].map((s) => `${t.id}/${s}`)));
    expect(given[30]!.lesson.track).toBe('attack');
  });

  it.each([1, 2, 3, 4, 5] as Level[])('level %i: a lesson on every training day for two years', (level) => {
    const p = P({ level, days: [0, 1, 2, 3, 4, 5, 6] });
    const { given } = train(p, 730);
    expect(given).toHaveLength(730);
    const turns = given.filter((g) => g.lesson.track !== 'course');
    // the three kinds of day take turns
    for (let i = 3; i < turns.length; i++) expect(turns[i]!.lesson.track).toBe(turns[i - 3]!.lesson.track);
    // never the same lesson twice within two weeks
    const k = keys(given);
    for (let i = 0; i < k.length; i++) expect(k.slice(i + 1, i + 15), `${i} ${k[i]}`).not.toContain(k[i]);
  });

  it('a day without opening the app changes nothing: the lesson waits', () => {
    const all = train(P(), 60);
    const missed = train(P(), 120, { miss: (i) => i % 3 === 1 });
    expect(keys(missed.given).slice(0, 10)).toEqual(keys(all.given).slice(0, 10));
  });

  it('new days or a new setup keep the place in the course', () => {
    const { given, notes } = train(P(), 21);
    const next = nextKey(course, P(), given, notes);
    for (const p of [P({ days: [6] }), P({ with: 'none' }), P({ minutes: 30 }), P({ days: [0, 1, 2, 3, 4, 5, 6] })]) expect(nextKey(course, p, given, notes)).toEqual(next);
  });

  it('planned lessons fall on training days and match what comes', () => {
    const p = P({ days: [2, 6] });
    const up = upcoming(course, p, [], [], START, 12);
    expect(up).toHaveLength(12);
    for (const g of up) expect([2, 6]).toContain(weekday(g.date));
    expect(keys(up)).toEqual(keys(train(p, 90).given).slice(0, 12));
  });
});

describe('the level matters', () => {
  const days = (level: Level, o: Partial<CoachProfile> = {}) => upcoming(course, P({ level, ...o }), [], [], START, 24);
  const text = (g: Given) => JSON.stringify(g.lesson.parts);
  it('no two levels get the same lessons', () => {
    // level 5 can only come from the first version; it gets the lessons of level 4
    const all = ([1, 2, 3, 4] as Level[]).map((l) => days(l).map(text));
    for (let a = 0; a < 4; a++)
      for (let b = a + 1; b < 4; b++) {
        const same = all[a]!.filter((x, i) => x === all[b]![i]).length;
        expect(same, `levels ${a + 1} and ${b + 1}`).toBeLessThan(3);
      }
  });
  it('a player who can rally learns serve, push and topspin first', () => {
    expect(days(2).slice(0, 3).map((g) => g.lesson.topicId)).toEqual(['c-serve', 'c-serve', 'c-push']);
  });
  it('a beginner alone is told how to hold the bat and where a serve bounces', () => {
    for (const w of ['partner', 'robot', 'alone', 'none'] as With[])
      expect(text(days(1, { with: w })[0]!), w).toContain('shake someone');
    for (const w of ['partner', 'robot', 'alone'] as With[]) {
      const first = days(1, { with: w }).find((g) => g.lesson.topicId === 'c-serve')!;
      expect(text(first), w).toContain('your side first');
      expect(text(first), w).not.toMatch(/set the robot/i);
    }
  });
  it('nobody has to serve before the serve lesson', () => {
    for (const w of ['partner', 'robot', 'alone'] as With[])
      for (const g of days(1, { with: w }).slice(0, 9)) expect(text(g).replace(/You learn to serve later/g, ''), `${w} ${g.lesson.topicId}`).not.toMatch(/\bserve/i);
  });
  it('no drill comes twice in one lesson, for anybody', () => {
    for (const level of [1, 2, 3, 4, 5] as Level[])
      for (const w of ['partner', 'robot', 'alone', 'none'] as With[])
        for (const minutes of [20, 30, 45, 60, 90] as Minutes[])
          for (const g of upcoming(course, P({ level, with: w, minutes }), [], [], START, 80)) {
            const all = g.lesson.parts.map((p) => p.do);
            expect(new Set(all).size, `${level} ${w} ${minutes} ${g.lesson.topicId}/${g.lesson.step}: ${all.join(' | ')}`).toBe(all.length);
          }
  });
  it('the second time a topic comes, it is harder', () => {
    for (const level of [3, 4] as Level[]) {
      const all = upcoming(course, P({ level }), [], [], START, 130);
      const again = all.filter((g) => g.lesson.round === 1);
      expect(again.length).toBeGreaterThan(20);
      for (const g of again) {
        const first = all.find((x) => x.lesson.topicId === g.lesson.topicId && x.lesson.step === g.lesson.step && !x.lesson.round)!;
        const drills = (x: Given) => JSON.stringify(x.lesson.parts.filter((p) => p.kind === 'drill' || p.kind === 'random').map((p) => [p.do, p.goal]));
        expect(drills(g), `${level} ${g.lesson.topicId}/${g.lesson.step}`).not.toBe(drills(first));
      }
    }
  });
  it('alone at the table, no part needs a second person', () => {
    for (const level of [1, 2, 3, 4] as Level[])
      for (const w of ['alone', 'none', 'robot'] as With[])
        for (const g of days(level, { with: w })) expect(text(g) + g.lesson.think, `${level} ${w} ${g.lesson.topicId}/${g.lesson.step}`).not.toMatch(/your partner|swap|other bat|today's shot/i);
  });
});

describe('tell your coach', () => {
  it('too hard: the same lesson again; too easy: one step further; not trained: it comes back', () => {
    expect(keys(train(P(), 14, { notes: { 0: 'too hard' } }).given).slice(0, 3)).toEqual(['c-forehand/1', 'c-forehand/1', 'c-forehand/2']);
    expect(keys(train(P(), 14, { notes: { 0: 'Too easy!' } }).given).slice(0, 2)).toEqual(['c-forehand/1', 'c-forehand/3']);
    expect(keys(train(P(), 14, { notes: { 0: "I didn't train" } }).given).slice(0, 2)).toEqual(['c-forehand/1', 'c-forehand/1']);
  });

  it('a weak shot gets an extra part in the next two lessons, and then stops', () => {
    const { given } = train(P({ level: 3 }), 28, { notes: { 1: 'my backhand was bad' } });
    const extra = given.map((g) => g.lesson.parts.find((p) => p.kind === 'extra')?.title ?? '-');
    const T = course.parts.extra.backhand.title;
    expect(extra.filter((e) => e === T).length).toBeGreaterThanOrEqual(1);
    expect(extra.filter((e) => e === T).length).toBeLessThanOrEqual(2);
    expect(extra.slice(4).every((e) => e === '-')).toBe(true);
  });

  const cases: [string, Partial<ReturnType<typeof hear>>][] = [
    ['backhand was bad', { weak: ['backhand'] }],
    ['My serve was great but the backhand was terrible', { weak: ['backhand'], good: ['serve'] }],
    ['forehand good, backhand not good', { weak: ['backhand'], good: ['forehand'] }],
    ['I missed a lot of pushes', { weak: ['push'] }],
    ['too easy', { pace: 'easy' }],
    ['It was too easy for me', { pace: 'easy' }],
    ['this was very hard', { pace: 'hard' }],
    ['not easy', { pace: 'hard' }],
    ['not too hard', {}],
    ['didn’t train', { skipped: true }],
    ['I did not have time today', { skipped: true }],
    ['I could not return his serves', { weak: ['return'] }],
    ['need more footwork', { weak: ['footwork'] }],
    ['My shoulder hurts', { pain: true }],
    ['I lost my match', { weak: ['match'] }],
    ['I want to practise my serve', { weak: ['serve'] }],
    ['my backhand was not bad', { good: ['backhand'] }],
    ['Sunny day', {}],
    ['we trained but skipped the last drill', {}],
    ["we didn't have time for the game", {}],
    ['The drill was way too hard for my partner but fine for me', { fine: true }],
    ["I didn't train on Wednesday", { skipped: true, day: 3 }],
    ['i miss wednesday', { away: 3 }],
    ['I missed Wednesday', { skipped: true, day: 3 }],
    ['I have no time on Friday', { away: 5 }],
    ['skip friday', { away: 5 }],
    ['next wednesday i have no time', { away: 3 }],
    ["we can't train tomorrow", { away: -1 }],
    ['next friday I have no time', { away: 5 }],
    ['no training until sunday', { away: 0 }],
    ['on wednesday the lesson was very hard', { pace: 'hard', day: 3 }],
    ['Monday was too easy', { pace: 'easy', day: 1 }],
    ['no time today', { skipped: true }],
    ['no pain today', {}],
    ['the first drill was easy, the second one impossible', { mixed: true }],
    ['we play only games', {}],
    ['can we do more smash', { weak: ['smash'] }],
    ['my flick is terrible', { weak: ['flick'] }],
    ['make it harder please', { pace: 'easy' }],
    ['i want easier lessons', { pace: 'hard' }],
    ['my friend not come', { setup: true }],
    ['I was sick', { skipped: true }],
    ['to much for me', { pace: 'hard' }],
    ['I can not do 20 hits, only 6', { pace: 'hard' }],
    ['it is difficult', { pace: 'hard' }],
    ['perfect', { fine: true }],
    ['we did 35 in a row', { fine: true }],
    ['my partner is on holiday next week', { setup: true }],
    ['we only had 30 minutes', { setup: true }],
    ['Receive was awful today, serves were fine', { weak: ['return'], good: ['serve'] }],
    ['my wrist hurts when I serve', { pain: true }],
  ];
  it.each(cases)('hears: %s', (text, want) => {
    expect(hear(text)).toEqual({ weak: [], good: [], ...want });
  });
  it('says so when it understands nothing', () => {
    expect(understood(hear('hello there'))).toBe(false);
    expect(understood(hear('too easy'))).toBe(true);
  });
  it('several weak shots take turns', () => {
    const n: CoachNote = { id: 'a', date: '2027-01-04', lessonDate: '2027-01-04', text: '', heard: { weak: ['backhand', 'serve'], good: [] } };
    expect(wishes([n], ['2027-01-04'])).toEqual(['backhand']);
    expect(wishes([n], ['2027-01-04', '2027-01-06', '2027-01-08'])).toEqual(['serve']);
    expect(wishes([n], ['2027-01-04', '2027-01-06', '2027-01-08', '2027-01-10', '2027-01-12'])).toEqual([]);
  });
});

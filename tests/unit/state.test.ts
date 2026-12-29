import { beforeEach, describe, expect, it } from 'vitest';
import old from '../fixtures/backup-v2.json';
import * as S from '../../src/ui/state';
import { addDays, isTrainingDay } from '../../src/coach/lesson';
import { fromBackup, toBackup } from '../../src/storage/backup';
import { emptyData } from '../../src/storage/schema';
import type { CoachProfile } from '../../src/coach/types';
import { noteText } from '../../src/strings/en';
import { nearDate } from '../../src/ui/format';

const MON = '2027-01-04';
const me: CoachProfile = { level: 1, hand: 'R', with: 'partner', days: [1, 3, 5], minutes: 60 };
const at = (d: string) => {
  S.today.value = d;
  S.openToday();
};
const key = () => `${S.todayGiven.value?.lesson.topicId}/${S.todayGiven.value?.lesson.step}`;

beforeEach(() => {
  S.data.value = emptyData();
  S.today.value = MON;
});

describe('a player using the app', () => {
  it('gets a lesson on a training day at once, and none on a rest day', () => {
    S.saveCoach(me);
    expect(key()).toBe('c-forehand/1');
    at('2027-01-05');
    expect(S.todayGiven.value).toBeUndefined();
    expect(S.comingLessons(1)[0]!.date).toBe('2027-01-06');
    S.trainToday();
    expect(key()).toBe('c-forehand/2');
    at('2027-01-06');
    expect(key()).toBe('c-forehand/3');
  });

  it('the schedule shows today before the lesson was opened', () => {
    S.saveCoach(me);
    S.today.value = '2027-01-06';
    expect(S.comingLessons(1)[0]!.date).toBe('2027-01-06');
    S.openToday();
    expect(S.comingLessons(1)[0]!.date).toBe('2027-01-08');
  });

  it('opening the app again on the same day changes nothing', () => {
    S.saveCoach(me);
    const before = S.todayGiven.value;
    at(MON);
    expect(S.todayGiven.value).toBe(before);
  });

  it('a change for today is only for today', () => {
    S.saveCoach(me);
    S.changeToday({ with: 'none' });
    S.changeToday({ minutes: 30 });
    expect(S.todayGiven.value).toMatchObject({ with: 'none', lesson: { minutes: 30, topicId: 'c-forehand' } });
    at('2027-01-06');
    expect(S.todayGiven.value).toMatchObject({ with: 'partner', lesson: { minutes: 60, step: 2 } });
  });

  it('"didn’t train" brings the lesson back, and undo takes that back', () => {
    S.saveCoach(me);
    const n = S.sendNote("I didn't train", MON);
    expect(S.coachReply(n)).toBe(noteText.skipped('The forehand', 'Wednesday'));
    expect(S.comingLessons(1)[0]!.lesson.step).toBe(1);
    S.removeNote(n.id);
    expect(S.comingLessons(1)[0]!.lesson.step).toBe(2);
  });

  it('a note about yesterday changes the lesson of today', () => {
    S.saveCoach({ ...me, days: [0, 1, 2, 3, 4, 5, 6] });
    at('2027-01-05');
    expect(key()).toBe('c-forehand/2');
    S.sendNote('too hard', MON);
    expect(key()).toBe('c-forehand/1');
  });

  it('the coach only promises what really happens', () => {
    S.saveCoach({ ...me, level: 3, days: [0, 1, 2, 3, 4, 5, 6] });
    const n = S.sendNote('backhand was bad', MON);
    const planned = S.comingLessons(2).some((g) => g.lesson.parts.some((p) => p.kind === 'extra'));
    expect(planned).toBe(true);
    expect(S.coachReply(n)).toBe(noteText.weak('backhand', 'tomorrow'));
    expect(S.coachReply(S.sendNote('blue shoes', MON))).toBe(noteText.unknown);
  });

  it('answers name the real lesson and the real day', () => {
    for (const level of [1, 2, 3, 4] as const)
      for (const text of ['too easy', 'too hard', 'didn’t train']) {
        S.data.value = emptyData();
        S.today.value = MON;
        S.saveCoach({ ...me, level });
        for (let i = 1; i < 60; i++) {
          const l = S.todayGiven.value?.lesson;
          if (l && i % 7 === 5) {
            const before = S.comingLessons(12).map((g) => `${g.date}${g.lesson.topicId}${g.lesson.step}`).join();
            const n = S.sendNote(text, S.today.value);
            const reply = S.coachReply(n);
            const coming = S.comingLessons(12);
            const where = `${level} ${text} ${l.topicId}/${l.step} of ${l.of}: ${reply}`;
            if (text !== 'too easy') {
              const again = coming.find((g) => g.lesson.topicId === l.topicId && g.lesson.step === l.step)!;
              expect(reply, where).toContain(nearDate(again.date, S.today.value).replace(/^T/, 't'));
            } else if (l.step >= l.of) {
              expect(coming.map((g) => `${g.date}${g.lesson.topicId}${g.lesson.step}`).join(), where).toBe(before);
              expect(reply, where).toMatch(/^Okay. This topic is finished anyway/);
            }
            S.removeNote(n.id);
          }
          at(addDays(MON, i));
        }
      }
  });

  it('"didn’t train on Wednesday" is about Wednesday', () => {
    S.saveCoach(me);
    at('2027-01-06');
    at('2027-01-08');
    S.sendNote("I didn't train on Wednesday", '2027-01-08');
    expect(S.data.value.given.map((g) => !!g.skipped)).toEqual([false, true, false]);
    expect(key()).toBe('c-forehand/2');
  });

  it('"no time on Friday" never changes a Friday that is over', () => {
    S.saveCoach(me);
    at('2027-01-06');
    at('2027-01-08');
    at('2027-01-11');
    const n = S.sendNote('I have no time on Friday', '2027-01-11');
    expect(S.data.value.given.some((g) => g.skipped)).toBe(false);
    expect(S.coachReply(n)).toBe(noteText.away('Friday'));
    // on that Friday, with the lesson open, it means today
    at('2027-01-15');
    S.sendNote('I have no time on Friday', '2027-01-15');
    expect(S.data.value.given.filter((g) => g.skipped).map((g) => g.date)).toEqual(['2027-01-15']);
  });

  it('"next friday" on a Friday is not today, and "Wednesday was too hard" is not today', () => {
    S.saveCoach({ ...me, level: 3 });
    at('2027-01-06');
    at('2027-01-08');
    S.sendNote('next friday I have no time', '2027-01-08');
    expect(S.data.value.given.some((g) => g.skipped)).toBe(false);
    const today = key();
    const n = S.sendNote('on wednesday the lesson was very hard', '2027-01-08');
    expect(n.lessonDate).toBe('2027-01-06');
    expect(key()).toBe(today);
    expect(S.coachReply(n)).toBe(noteText.hard('Short backspin serve', 'Wednesday'));
    const none = S.sendNote('tuesday was too easy', '2027-01-08');
    expect(S.coachReply(none)).toBe(noteText.noLesson);
  });

  it('after pain, the next lesson asks first', () => {
    S.saveCoach(me);
    S.sendNote('my wrist hurts', MON);
    at('2027-01-06');
    expect(S.hurtBefore('2027-01-06')).toBe(true);
    at('2027-01-08');
    expect(S.hurtBefore('2027-01-08')).toBe(false);
  });

  it('new training days keep past lessons and the place in the course', () => {
    S.saveCoach(me);
    at('2027-01-06');
    S.saveCoach({ ...me, days: [2, 4], minutes: 45 });
    // Wednesday is no longer a training day: lesson 2 waits for Thursday
    expect(S.data.value.given.map((g) => g.date)).toEqual([MON]);
    expect(S.comingLessons(1)[0]).toMatchObject({ date: '2027-01-07', lesson: { topicId: 'c-forehand', step: 2, minutes: 45 } });
  });

  it('an old player keeps everything and goes on with lessons', () => {
    const d = fromBackup(JSON.stringify(old));
    S.replaceAll(d);
    S.openToday();
    expect(S.todayGiven.value!.lesson.parts.length).toBeGreaterThan(4);
    const again = fromBackup(toBackup(S.data.value, 'x'));
    expect(again.logs).toEqual(old.logs);
    expect(again.program).toEqual(old.program);
    expect(again.profile).toEqual(old.profile);
    expect(again.given).toHaveLength(1);
  });

  it('120 days: a lesson on every opened training day, and changes in the middle never break it', () => {
    S.saveCoach(me);
    let p = me;
    let opened = 0;
    for (let i = 0; i < 120; i++) {
      const d = addDays(MON, i);
      S.today.value = d;
      if (i === 40) S.saveCoach((p = { ...me, days: [6] }));
      if (i === 60) S.saveCoach((p = { ...me, days: [1, 2, 3, 4, 5], minutes: 30, with: 'robot' }));
      if (!isTrainingDay(p, d) || i % 11 === 4) continue; // some days they don't open the app
      S.openToday();
      opened++;
      expect(S.todayGiven.value, d).toBeDefined();
      if (i % 9 === 0) S.sendNote(['too easy', 'too hard', 'serve was bad', 'didn’t train'][i % 4]!, d);
      expect(S.comingLessons(5)).toHaveLength(5);
    }
    expect(S.data.value.given.length).toBe(opened);
  });
});

import { useEffect, useState } from 'preact/hooks';
import type { Given, Minutes, With } from '../../coach/types';
import { Button } from '../../design/components';
import { Icon } from '../../design/icons';
import { common, todayText as T, withText } from '../../strings/en';
import { changeToday, coach, comingLessons, data, dismiss, hurtBefore, keepAwake, lastTime, openToday, today, todayGiven, trainToday } from '../state';
import { dayMonth, forHand, longDate, nearDate } from '../format';
import { BottomNav } from '../components/BottomNav';
import { Dialog, OptionRow, Segmented } from '../components/Controls';
import { LessonView } from '../components/LessonView';
import { NoteBox } from '../components/NoteBox';

/** iPhone or iPad in the browser, not opened from the Home Screen. */
function iosBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return ios && !(navigator as { standalone?: boolean }).standalone;
}

export function Gear() {
  return (
    <a class="gear" href="#/settings" aria-label={common.settings}>
      <Icon name="settings" size={26} />
    </a>
  );
}

export function LessonHead({ given, children }: { given: Given; children?: preact.ComponentChildren }) {
  const l = given.lesson;
  const again = lastTime(l, given.date);
  return (
    <header class="lessonhead">
      <div class="lessonhead__in">
        <div class="lessonhead__top">
          <p>{longDate(given.date)}</p>
          {children}
        </div>
        <h1>{l.title}</h1>
        <p class="lessonhead__facts">
          {T.lessonOf(l.step, l.of)} · {T.minutes(l.minutes)} · {withText[given.with].inline}
        </p>
        {again ? <p class="lessonhead__facts">{T.again(dayMonth(again))}{l.round ? ` ${T.harder}` : ''}</p> : null}
        <div class="think">
          <p class="think__label">{T.think}</p>
          <p class="think__text">{forHand(l.think, coach.value?.hand)}</p>
        </div>
      </div>
    </header>
  );
}

/** Where you were in today's lesson, so a look at another page doesn't lose it. */
let place = { date: '', y: 0 };

function useKeepPlace(date: string | undefined) {
  useEffect(() => {
    if (!date) return;
    const y = place.date === date ? place.y : 0;
    // after the router went to the top
    const raf = y ? requestAnimationFrame(() => requestAnimationFrame(() => window.scrollTo(0, y))) : 0;
    const keep = () => {
      if (location.hash.replace(/^#\/?/, '').startsWith('today') || location.hash === '') place = { date, y: window.scrollY };
    };
    const t = setTimeout(() => addEventListener('scroll', keep, { passive: true }), 200);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t);
      removeEventListener('scroll', keep);
    };
  }, [date]);
}

export function Today() {
  useEffect(openToday, [today.value, coach.value]);
  const given = todayGiven.value;
  // the phone lies next to the table: don't let it go dark during a lesson
  useEffect(() => (given ? keepAwake() : undefined), [!!given]);
  useKeepPlace(given?.date);
  const next = comingLessons(1)[0];
  const [change, setChange] = useState(false);
  const last = data.value.given[data.value.given.length - 1];
  const hint = iosBrowser() && !data.value.dismissed.includes('ios-home') && data.value.given.length > 0;

  return (
    <div class="screen">
      {given ? (
        <>
          <LessonHead given={given}>
            <Gear />
          </LessonHead>
          <LessonView key={given.date + given.lesson.topicId} given={given}>
            <div class="under">
              <button type="button" class="link" onClick={() => setChange(true)}>
                {T.change}
              </button>
            </div>
            {hurtBefore(given.date) ? <p class="hurt">{T.painAgain}</p> : null}
          </LessonView>
        </>
      ) : (
        <header class="lessonhead lessonhead--rest">
          <div class="lessonhead__in">
            <div class="lessonhead__top">
              <p>{longDate(today.value)}</p>
              <Gear />
            </div>
            <h1>{!last && next ? T.firstTitle(inline(nearDate(next.date, today.value))) : T.restTitle}</h1>
            {last ? <p class="lessonhead__facts">{T.restBody}</p> : null}
            <Button kind="onhead" onClick={trainToday}>
              {T.trainAnyway}
            </Button>
          </div>
        </header>
      )}

      {hint ? (
        <aside class="hint">
          <p>{T.homeHint}</p>
          <Button kind="quiet" onClick={() => dismiss('ios-home')}>
            {T.homeOk}
          </Button>
        </aside>
      ) : null}

      {given || last ? <NoteBox lessonDate={(given ?? last)!.date} /> : null}

      {next ? (
        <section class="next">
          <h2>{T.next}</h2>
          <a class="row" href={`#/lesson/${next.date}`}>
            <span class="row__main">
              <strong>{next.lesson.title}</strong>
              <span>
                {nearDate(next.date, today.value)} · {T.minutes(next.lesson.minutes)}
              </span>
            </span>
            <Icon name="forward" size={22} />
          </a>
        </section>
      ) : null}

      {change && given ? <ChangeToday given={given} onClose={() => setChange(false)} /> : null}
      <BottomNav active="today" />
    </div>
  );
}

const inline = (s: string) => (s === common.tomorrow ? s.toLowerCase() : s);

function ChangeToday({ given, onClose }: { given: Given; onClose: () => void }) {
  const minutes = given.lesson.minutes as Minutes;
  return (
    <Dialog
      open
      title={T.changeTitle}
      onClose={onClose}
      actions={
        <Button wide onClick={onClose}>
          {T.changeDone}
        </Button>
      }
    >
      <p class="muted">{T.changeBody}</p>
      <div class="stack">
        {(['partner', 'robot', 'alone', 'none'] as With[]).map((w) => (
          <OptionRow title={withText[w].name} selected={given.with === w} onClick={() => changeToday({ with: w })} />
        ))}
      </div>
      <Segmented
        label={T.minutes(minutes)}
        value={minutes}
        onChange={(m) => changeToday({ minutes: m })}
        options={([20, 30, 45, 60, 90] as Minutes[]).map((m) => ({ value: m, label: `${m}` }))}
      />
    </Dialog>
  );
}

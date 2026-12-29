import { course, oldNames } from '../../content/load';
import type { Given } from '../../coach/types';
import { Icon } from '../../design/icons';
import { common, dayLong, dayShort, scheduleText as T, todayText, withText } from '../../strings/en';
import { addDays, courseTopics } from '../../coach/lesson';
import { coach, comingLessons, data, lessonOn, today, todayGiven } from '../state';
import { dayMonth, longDate, mondayOf, monthOf, shortDay } from '../format';
import { back } from '../router';
import { BackBar, BottomNav } from '../components/BottomNav';
import { LessonView } from '../components/LessonView';
import { NoteBox } from '../components/NoteBox';
import { Gear, LessonHead } from './Today';

export function Schedule() {
  const p = coach.value!;
  const d = data.value;
  const now = todayGiven.value;
  const coming = [...(now ? [now] : []), ...comingLessons(Math.max(6, p.days.length * 2))];
  const past = d.given.filter((g) => g.date < today.value).reverse();
  const weeks = new Map<string, Given[]>();
  for (const g of coming) weeks.set(mondayOf(g.date), [...(weeks.get(mondayOf(g.date)) ?? []), g]);
  const months = new Map<string, Given[]>();
  for (const g of past) months.set(monthOf(g.date), [...(months.get(monthOf(g.date)) ?? []), g]);
  const thisMonday = mondayOf(today.value);
  const weekName = (m: string) => (m === thisMonday ? T.thisWeek : m === addDays(thisMonday, 7) ? T.nextWeek : T.weekOf(dayMonth(m)));
  const topics = courseTopics(course, p.level);
  const inCourse = coming[0]?.lesson.track === 'course' ? topics.findIndex((t) => t.id === coming[0]!.lesson.topicId) + 1 : 0;
  const order = [...p.days].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
  const days = p.days.length === 7 ? T.everyDay : p.days.length === 1 ? dayLong[p.days[0]!]! : order.map((x) => dayShort[x]).join(', ');
  const oldDone = d.logs.map((l) => l.date).filter(Boolean).sort();

  return (
    <div class="screen">
      <header class="pagehead pagehead--row">
        <h1>{T.title}</h1>
        <Gear />
      </header>
      <p>{T.summary(days, p.minutes, withText[p.with].inline)}</p>
      <a class="link" href="#/setup">
        {T.change}
      </a>

      <section class="where">
        {inCourse ? (
          <>
            <p>
              <strong>{T.course(inCourse, topics.length)}</strong>
            </p>
            <div class="where__bar" aria-hidden="true">
              {topics.map((_, i) => (
                <span class={i < inCourse - 1 ? 'is-done' : i === inCourse - 1 ? 'is-now' : ''} />
              ))}
            </div>
          </>
        ) : (
          <p>{p.level <= 2 ? T.courseDone : T.rotation}</p>
        )}
      </section>

      {[...weeks.entries()].map(([m, list]) => (
        <section class="week">
          <h2>{weekName(m)}</h2>
          {list.map((g) => (
            <LessonRow given={g} isToday={g.date === today.value} />
          ))}
        </section>
      ))}
      <p class="muted">{T.plan}</p>

      <section class="week week--past">
        <h2>{T.past}</h2>
        {past.length ? (
          [...months.entries()].map(([m, list]) => (
            <>
              <h3>{m}</h3>
              {list.map((g) => (
                <LessonRow given={g} past />
              ))}
            </>
          ))
        ) : (
          <p class="muted">{T.noPast}</p>
        )}
      </section>

      {oldDone.length ? (
        <section class="week">
          <h2>{T.old}</h2>
          <p>{T.oldSessions(oldDone.length)}</p>
          <p class="muted">{T.oldSince(longDate(oldDone[0]!), longDate(oldDone[oldDone.length - 1]!))}</p>
        </section>
      ) : null}

      {d.journal.length ? (
        <section class="week">
          <h2>{T.matches}</h2>
          {[...d.journal]
            .sort((a, b) => b.date.localeCompare(a.date))
            .map((j) => (
              <div class="oldmatch">
                <strong>
                  {j.won === true ? T.won : j.won === false ? T.lost : T.noResult}
                  {j.score ? `, ${j.score}` : ''}
                </strong>
                <span class="muted">
                  {longDate(j.date)} · {oldNames.opponents.find((o) => o.id === j.opponentStyle)?.name ?? ''}
                  {j.lefty ? `, ${T.lefty}` : ''}
                </span>
                {j.note ? <span>{j.note}</span> : null}
              </div>
            ))}
        </section>
      ) : null}
      <BottomNav active="schedule" />
    </div>
  );
}

function LessonRow({ given: g, isToday, past }: { given: Given; isToday?: boolean; past?: boolean }) {
  const notes = past ? data.value.notes.filter((n) => n.lessonDate === g.date) : [];
  return (
    <a class={`row row--date${isToday ? ' is-today' : ''}`} href={isToday ? '#/today' : `#/lesson/${g.date}`}>
      <span class="row__date">
        <span>{isToday ? common.today : shortDay(g.date)}</span>
        <strong class="num">{Number(g.date.slice(8))}</strong>
      </span>
      <span class="row__main">
        <strong>{g.lesson.title}</strong>
        <span>{g.skipped ? T.skipped : g.lesson.track === 'course' ? todayText.lessonOf(g.lesson.step, g.lesson.of) : `${T.track[g.lesson.track]} · ${todayText.lessonOf(g.lesson.step, g.lesson.of).toLowerCase()}`}</span>
        {notes.map((n) => (
          <span class="row__note">“{n.text}”</span>
        ))}
      </span>
      <Icon name="forward" size={22} />
    </a>
  );
}

/** One lesson: from the past, or planned. */
export function LessonPage({ date }: { date: string }) {
  const found = lessonOn(date);
  return (
    <div class="screen">
      <BackBar label={common.back} onBack={() => back('/schedule')} />
      {found ? (
        <>
          <LessonHead given={found.given} />
          <LessonView given={found.given} />
          {found.planned ? <p class="muted pad">{T.plan}</p> : <NoteBox lessonDate={date} />}
        </>
      ) : (
        <p>{T.notFound}</p>
      )}
      <BottomNav active="schedule" />
    </div>
  );
}

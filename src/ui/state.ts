import { computed, signal } from '@preact/signals';
import { course } from '../content/load';
import { addDays, isTrainingDay, lessonFor, notLearnedYet, sameArea, topicOf, upcoming, weekday } from '../coach/lesson';
import { aboutFuture, hear, understood } from '../coach/notes';
import type { Area, CoachNote, CoachProfile, Given, Lesson, Minutes, With } from '../coach/types';
import { dayLong, noteText } from '../strings/en';
import { nearDate } from './format';
import { clearAll, IDB_KEYS, loadAll, saveIdb, saveLocal } from '../storage/persist';
import { emptyData, type AppData, type ServeLabEntry, type Settings } from '../storage/schema';

export const data = signal<AppData>(emptyData());
export const loaded = signal(false);

/** Device-local date, YYYY-MM-DD. */
export function todayStr(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const today = signal(todayStr());
if (typeof window !== 'undefined') {
  // keep "today" right when the app stays open past midnight
  const check = () => {
    const t = todayStr();
    if (t !== today.value) today.value = t;
  };
  setInterval(check, 60_000);
  document.addEventListener('visibilitychange', check);
}

export const coach = computed(() => data.value.coach);

export function applyTheme(t: Settings['theme']) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (t === 'auto') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', t);
}

export async function init() {
  // ask the browser to keep our data even when storage runs low (no prompt in most browsers)
  try {
    void navigator.storage?.persist?.();
  } catch {
    /* ignore */
  }
  const d = await loadAll();
  data.value = d;
  if (d.coach) saveLocal(d);
  applyTheme(d.settings.theme);
  loaded.value = true;
}

function update(patch: Partial<AppData>) {
  const next = { ...data.value, ...patch };
  data.value = next;
  if ('profile' in patch || 'settings' in patch || 'coach' in patch) saveLocal(next);
  for (const k of IDB_KEYS) if (k in patch) void saveIdb(k, next[k] as never);
}

/* ---------- today's lesson ---------- */

export const todayGiven = computed<Given | undefined>(() => data.value.given.find((g) => g.date === today.value));

function makeToday(change: { with?: With; minutes?: Minutes } = {}): Given | null {
  const d = data.value;
  if (!d.coach) return null;
  const p: CoachProfile = { ...d.coach, with: change.with ?? d.coach.with, minutes: change.minutes ?? d.coach.minutes };
  return { date: today.value, lesson: lessonFor(course, p, d.given, d.notes, today.value), with: p.with };
}

function putToday(g: Given | null) {
  if (!g) return;
  update({ given: [...data.value.given.filter((x) => x.date !== g.date), g].sort((a, b) => a.date.localeCompare(b.date)) });
}

/** On a training day, opening Today gives the lesson. A day without opening the app gives nothing: the lesson waits. */
export function openToday() {
  const p = coach.value;
  if (p && !todayGiven.value && isTrainingDay(p, today.value)) putToday(makeToday());
}

export function trainToday() {
  if (!todayGiven.value) putToday(makeToday());
}

/** Another partner or another length, only for today. */
export function changeToday(change: { with?: With; minutes?: Minutes }) {
  const g = todayGiven.value;
  putToday(makeToday({ with: change.with ?? g?.with, minutes: change.minutes ?? (g?.lesson.minutes as Minutes | undefined) }));
}

/** Rebuild today's lesson after an earlier note or a new setup. Keeps a partner picked for today. */
function rebuildToday(keep: boolean) {
  const g = todayGiven.value;
  if (!g || data.value.notes.some((n) => n.lessonDate === g.date)) return;
  putToday(makeToday(keep ? { with: g.with, minutes: g.lesson.minutes as Minutes } : {}));
}

export function saveCoach(p: CoachProfile) {
  const first = !data.value.coach;
  update({ coach: p });
  if (first) openToday();
  else if (!isTrainingDay(p, today.value) && todayGiven.value && !data.value.notes.some((n) => n.lessonDate === today.value)) {
    // today is no longer a training day: the lesson waits for the next one
    update({ given: data.value.given.filter((g) => g.date !== today.value) });
  } else rebuildToday(false);
}

/** The next lessons: after today, or from today if today's lesson wasn't opened yet. */
export function comingLessons(count: number): Given[] {
  const d = data.value;
  return d.coach ? upcoming(course, d.coach, d.given, d.notes, todayGiven.value ? addDays(today.value, 1) : today.value, count) : [];
}

/** The lesson of a date: the one you were shown, or the one that is planned. */
export function lessonOn(date: string): { given: Given; planned: boolean } | null {
  const past = data.value.given.find((g) => g.date === date);
  if (past) return { given: past, planned: false };
  const next = comingLessons(40).find((g) => g.date === date);
  return next ? { given: next, planned: true } : null;
}

/** The same topic and step, shown before. */
export function lastTime(l: Lesson, date: string): string | null {
  const g = data.value.given.filter((x) => x.date < date && !x.skipped && x.lesson.topicId === l.topicId && x.lesson.step === l.step).pop();
  return g?.date ?? null;
}

/** The lesson before this one ended with a note about pain. */
export function hurtBefore(date: string): boolean {
  const d = data.value;
  const prev = d.given.filter((g) => g.date < date).pop();
  return !!prev && d.notes.some((n) => n.heard.pain && n.lessonDate === prev.date);
}

/** Keep the screen on while a lesson is open, for two hours at most. Does nothing where the browser can't. */
export function keepAwake(): () => void {
  type Lock = { release(): Promise<void> };
  const wl = (navigator as unknown as { wakeLock?: { request(t: 'screen'): Promise<Lock> } }).wakeLock;
  if (!wl) return () => undefined;
  let lock: Lock | null = null;
  let on = true;
  const get = () => {
    if (on && document.visibilityState === 'visible') wl.request('screen').then((l) => (on ? (lock = l) : void l.release()), () => undefined);
  };
  const stop = () => {
    on = false;
    document.removeEventListener('visibilitychange', get);
    void lock?.release().catch(() => undefined);
  };
  get();
  document.addEventListener('visibilitychange', get);
  const end = setTimeout(stop, 2 * 60 * 60_000);
  return () => {
    clearTimeout(end);
    stop();
  };
}

/* ---------- tell your coach ---------- */

let seq = 0;

export function sendNote(text: string, about: string | null): CoachNote {
  const d = data.value;
  const heard = hear(text);
  if (heard.away === weekday(today.value) && about === today.value && !aboutFuture(text)) {
    // "no time on Friday", written on that Friday, with the lesson open
    delete heard.away;
    heard.skipped = true;
  }
  let lessonDate = about;
  if ((heard.skipped || heard.pace) && heard.day !== undefined) {
    // "I didn't train on Wednesday", "Monday was too hard": that day, not today
    let day = heard.day < 0 ? addDays(today.value, -1) : today.value;
    while (heard.day >= 0 && weekday(day) !== heard.day) day = addDays(day, -1);
    lessonDate = d.given.some((g) => g.date === day) ? day : null;
  }
  const note: CoachNote = { id: `n${Date.now().toString(36)}${seq++}`, date: today.value, about: about ?? undefined, lessonDate, text: text.trim(), heard };
  update({
    notes: [...d.notes, note],
    ...(heard.skipped && lessonDate ? { given: d.given.map((g) => (g.date === lessonDate ? { ...g, skipped: true } : g)) } : {}),
  });
  if (lessonDate && lessonDate < today.value) rebuildToday(true);
  return note;
}

export function removeNote(id: string) {
  const d = data.value;
  const note = d.notes.find((n) => n.id === id);
  if (!note) return;
  const notes = d.notes.filter((n) => n.id !== id);
  const stillSkipped = notes.some((n) => n.lessonDate === note.lessonDate && n.heard.skipped);
  update({
    notes,
    ...(note.heard.skipped && !stillSkipped
      ? { given: d.given.map((g) => (g.date === note.lessonDate ? { date: g.date, lesson: g.lesson, with: g.with } : g)) }
      : {}),
  });
  if (note.lessonDate && note.lessonDate < today.value) rebuildToday(true);
}

/** What the coach answers. Every promise is looked up in the real next lessons. */
export function coachReply(n: CoachNote): string {
  const h = n.heard;
  const T = noteText;
  const d = data.value;
  const out: string[] = [];
  const lesson = d.given.find((g) => g.date === n.lessonDate)?.lesson;
  const after = lesson ? [...d.given.filter((g) => g.date > n.lessonDate! && !g.skipped), ...comingLessons(24)] : [];
  const when = (g: Given) => inline(nearDate(g.date, today.value));
  // only the last word about a lesson counts
  const lastWord = !d.notes.slice(d.notes.indexOf(n) + 1).some((x) => x.lessonDate === n.lessonDate && (x.heard.pace || x.heard.skipped));

  if (h.pain) out.push(T.pain);
  if (h.skipped && !n.lessonDate) out.push(T.waited);
  else if (h.pace && h.day !== undefined && !n.lessonDate) out.push(T.noLesson);
  else if ((h.skipped || h.pace) && lesson) {
    const again = after.find((g) => g.lesson.topicId === lesson.topicId && g.lesson.step === lesson.step);
    const next = after.find((g) => g.lesson.track === lesson.track) ?? after[0];
    if (!lastWord) out.push(T.old);
    else if (h.pace === 'easy') {
      const oldEnd = lesson.step >= lesson.of;
      if (!next || again === next) out.push(T.old);
      else out.push((oldEnd ? T.easyNew : T.easy)(next.lesson.title, when(next)));
    } else out.push(again ? (h.skipped ? T.skipped : T.hard)(lesson.title, when(again)) : T.old);
  }
  if (h.away !== undefined) out.push(h.away >= 0 ? T.away(dayLong[h.away]!) : T.awaySome);
  if (h.mixed) out.push(T.mixed);
  if (h.good.length) out.push(T.good(names(h.good)));
  for (const a of h.weak) {
    const extra = after.find((g) => g.lesson.parts.some((p) => p.kind === 'extra' && p.title === course.parts.extra[a].title));
    const next = after[0];
    const topic = next && topicOf(course, next.lesson.topicId);
    const later = next && notLearnedYet(course, a, next.lesson.topicId);
    if (topic && sameArea(a, topic)) out.push(T.weakAlready(T.areas[a], when(next!)));
    else if (extra && extra !== undefined && after.indexOf(extra) < 6) out.push(T.weak(T.areas[a], when(extra)));
    else if (later) {
      const g = after.find((x) => x.lesson.topicId === later.id);
      out.push(T.later(later.title, g ? when(g) : ''));
    } else out.push(T.old);
  }
  if (h.setup) out.push(T.setup);
  if (h.fine && !h.setup) out.push(T.fine);
  if (!understood(h)) out.push(T.unknown);
  return [...new Set(out)].join(' ');
}

const inline = (s: string) => (/^(Tomorrow|Today|Yesterday)$/.test(s) ? s.toLowerCase() : s);

function names(list: Area[]): string {
  const n = list.map((a) => noteText.areas[a]);
  return n.length < 2 ? n.join('') : `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}`;
}

/* ---------- the rest ---------- */

export function setSettings(s: Partial<Settings>) {
  const settings = { ...data.value.settings, ...s };
  update({ settings });
  applyTheme(settings.theme);
}

export function dismiss(id: string) {
  if (!data.value.dismissed.includes(id)) update({ dismissed: [...data.value.dismissed, id] });
}

export function saveServeLab(e: ServeLabEntry) {
  update({ serveLab: [...data.value.serveLab, e] });
}

export function replaceAll(d: AppData) {
  update({ ...d });
  applyTheme(d.settings.theme);
}

export async function resetAll() {
  await clearAll();
  data.value = emptyData();
  applyTheme('auto');
}


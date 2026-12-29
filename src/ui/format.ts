import { addDays, weekday } from '../coach/lesson';
import { common, dayLong, dayShort, monthLong } from '../strings/en';

/** "Tuesday 29 December" */
export function longDate(d: string): string {
  return `${dayLong[weekday(d)]} ${Number(d.slice(8))} ${monthLong[Number(d.slice(5, 7)) - 1]}`;
}

/** "29 December" */
export function dayMonth(d: string): string {
  return `${Number(d.slice(8))} ${monthLong[Number(d.slice(5, 7)) - 1]}`;
}

/** "December 2026" */
export function monthOf(d: string): string {
  return `${monthLong[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}`;
}

export const shortDay = (d: string) => dayShort[weekday(d)]!;

/** "Tomorrow", "Thursday", or "Thursday 7 January" when it is more than a week away */
export function nearDate(d: string, today: string): string {
  if (d === addDays(today, 1)) return common.tomorrow;
  if (d === today) return common.today;
  if (d === addDays(today, -1)) return common.yesterday;
  return d > today && d < addDays(today, 7) ? dayLong[weekday(d)]! : longDate(d);
}

export function mondayOf(d: string): string {
  return addDays(d, -((weekday(d) + 6) % 7));
}

/** The course is written for right-handed players. For left-handed ones, left and right change places. */
export function forHand(text: string, hand: 'R' | 'L' | undefined): string {
  if (hand !== 'L') return text;
  return text.replace(/\b(left|right|Left|Right)\b(?!( back)? (after|in front|away))/g, (w) =>
    ({ left: 'right', right: 'left', Left: 'Right', Right: 'Left' })[w]!,
  );
}

import type { Course, CourseMove, PartsText, Topic } from '../coach/types';
import type { SpinHelper } from './types';
import meta from '../../content/meta.json';
import beginner from '../../content/course/beginner.json';
import attack from '../../content/course/attack.json';
import serve from '../../content/course/serve.json';
import move from '../../content/course/move.json';
import parts from '../../content/course/parts.json';
import moves from '../../content/course/moves.json';
import words from '../../content/course/words.json';
import spin from '../../content/spin-helper.json';
import oldJournal from '../../content/journal.json';

export const version = meta.version;

export const course: Course = {
  beginner: beginner as unknown as Topic[],
  attack: attack as unknown as Topic[],
  serve: serve as unknown as Topic[],
  move: move as unknown as Topic[],
  parts: parts as unknown as PartsText,
  moves: moves as unknown as CourseMove[],
  words: words as unknown as [string, string][],
};

export const moveById = new Map(course.moves.map((m) => [m.id, m]));
export const spinHelper = spin as unknown as SpinHelper;
/** Names for matches saved by the first version of the app. */
export const oldNames = oldJournal as unknown as { tags: { id: string; name: string }[]; opponents: { id: string; name: string }[] };

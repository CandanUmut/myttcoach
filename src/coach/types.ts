/* The coach: a course of topics, turned into one lesson per training day. Pure data and functions, no DOM. */

export type With = 'partner' | 'robot' | 'alone' | 'none';
export type Level = 1 | 2 | 3 | 4 | 5;
export type Minutes = 20 | 30 | 45 | 60 | 90;
export type Track = 'course' | 'attack' | 'serve' | 'move';
export type Area = 'forehand' | 'backhand' | 'serve' | 'return' | 'push' | 'topspin' | 'block' | 'footwork' | 'match';

export interface CoursePart {
  do: string;
  goal?: string;
  /** Ball path, e.g. ["B>bs", "b>F"]: capitals are my side, small letters the partner's; "s" means short. */
  path?: string[];
  /** Both players do the same thing, so there is nothing to swap. */
  both?: boolean;
}

export interface Topic {
  id: string;
  title: string;
  /** Short name used inside sentences, e.g. "forehand". */
  short: string;
  move: string;
  kind?: 'serve';
  levels?: [Level, Level];
  think: string;
  a: CoursePart;
  b: CoursePart;
  c: CoursePart;
  game: string;
  match?: string;
  ra?: string;
  rb?: string;
  sa: string;
  sb: string;
  wall?: string;
  fix: [string, string][];
}

export interface CourseMove {
  id: string;
  name: string;
  group: 'stroke' | 'serve' | 'feet';
  what: string;
  when: string;
  do: string[];
  fix: [string, string][];
}

export interface PartsText {
  warmup: string[];
  cooldown: string[];
  rally: Record<With, string[]>;
  /** The very first lesson, and the lessons before the backhand is learned. */
  first: string;
  early: string[];
  serve: { '1': string[]; '2': string[]; none: string[] };
  count: { partner: string; match: string };
  robotGame: string[];
  robotRandom: string[];
  aloneGame: string[];
  noneGame: string[];
  headPoints: string[];
  aloneServe: string[];
  extra: Record<Area, { title: string; partner: string; robot: string; solo: string }>;
}

export interface Course {
  beginner: Topic[];
  attack: Topic[];
  serve: Topic[];
  move: Topic[];
  parts: PartsText;
  moves: CourseMove[];
  words: [string, string][];
}

export interface CoachProfile {
  level: Level;
  hand: 'R' | 'L';
  with: With;
  /** 0 = Sunday … 6 = Saturday */
  days: number[];
  minutes: Minutes;
  name?: string;
}

export interface LessonPart {
  kind: 'warmup' | 'rally' | 'learn' | 'drill' | 'random' | 'extra' | 'serve' | 'game' | 'cooldown';
  minutes: number;
  title: string;
  do: string;
  goal?: string;
  path?: string[];
  /** "Swap after 7 minutes" */
  swapAfter?: number;
  /** Show the 3D move here. */
  move?: string;
  /** Name of the last lesson's topic, for a short review. */
  review?: string;
}

/** Where a lesson sits in the course. */
export interface LessonKey {
  track: Track;
  topicId: string;
  /** 1, 2 or 3: learn it, make it steady, use it. */
  step: number;
}

export interface Lesson extends LessonKey {
  title: string;
  think: string;
  move: string;
  fix: [string, string][];
  parts: LessonPart[];
  minutes: number;
}

/** A lesson the player was shown on a training day. Its content is kept, so the past never changes. */
export interface Given {
  date: string; // YYYY-MM-DD
  lesson: Lesson;
  with: With;
  /** The player said they did not train: the lesson comes back. */
  skipped?: boolean;
}

export interface CoachNote {
  id: string;
  date: string;
  /** Date of the lesson it is about. */
  lessonDate: string | null;
  text: string;
  heard: Heard;
}

export interface Heard {
  pace?: 'easy' | 'hard';
  skipped?: boolean;
  weak: Area[];
  good: Area[];
  pain?: boolean;
}

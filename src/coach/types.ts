/* The coach: a course of topics, turned into one lesson per training day. Pure data and functions, no DOM. */

export type With = 'partner' | 'robot' | 'alone' | 'none';
export type Level = 1 | 2 | 3 | 4 | 5;
export type Minutes = 20 | 30 | 45 | 60 | 90;
export type Track = 'course' | 'attack' | 'serve' | 'move';
export type Area = 'forehand' | 'backhand' | 'serve' | 'return' | 'push' | 'topspin' | 'block' | 'footwork' | 'match' | 'smash' | 'flick';

export interface CoursePart {
  do: string;
  goal?: string;
  /** The goal when this drill comes a second time, a lesson later. */
  goal2?: string;
  /** Ball path, e.g. ["!B>bs", "b>F", "|b>B"]: capitals are my side, small letters the partner's; "s" means short,
      "!" a serve, "|" instead of the ball before it. */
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
  /** The same, when nobody plays the ball to you. */
  thinkSolo?: string;
  a: CoursePart;
  b: CoursePart;
  c: CoursePart;
  /** For strong players: the drill after c, at match speed. */
  up?: string;
  /** Its goal, if the goal of c doesn't fit. */
  upGoal?: string;
  game: string;
  match?: string;
  ra?: string;
  rb?: string;
  rc?: string;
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
  /** Before serves are learned. */
  noServe: string;
  aloneEarly: string[];
  /** With a robot, before the player can move and hit. */
  robotEarly: string[];
  robotFirst: string[];
  /** More drills like in a match, for the second time a topic comes. {short} = the topic in a word or two. */
  upShot: string[];
  upMove: string[];
  /** Hitting your own dropped ball. {shot} = name of the move. */
  drop: string;
  dropMove: string[];
  throwHigh: string;
  throwMove: string[];
  serve: { '1': string[]; '2': string[]; '3': string[]; none: string[] };
  count: { partner: string; long: string; match: string };
  robotGame: string[];
  robotRandom: string[];
  aloneGame: string[];
  noneGame: string[];
  headPoints: string[];
  aloneServe: string[];
  extra: Record<Area, { title: string; partner: string; partner3: string; robot: string; alone: string; solo: string }>;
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
  /** How many lessons this topic has. */
  of: number;
  /** How often this topic was finished before. The second time is harder. */
  round?: number;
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
  /** Where it was written: the lesson on the screen. */
  about?: string;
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
  /** "I didn't train on Wednesday", "Monday was too hard": the weekday, or -1 for yesterday */
  day?: number;
  /** "No time on Friday": a day that comes, or maybe one that is over */
  away?: number;
  /** Easy and hard in one note */
  mixed?: boolean;
  /** Something nice without a shot in it */
  fine?: boolean;
  /** Another partner, another length: that is for the setup, not for the lessons */
  setup?: boolean;
}

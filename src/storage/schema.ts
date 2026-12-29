import type { CoachNote, CoachProfile, Given } from '../coach/types';
import type { LandingZone, ServeTarget } from '../tools/serveLab';

export const SCHEMA_VERSION = 3;

export interface Settings {
  theme: 'auto' | 'light' | 'dark';
}

export const defaultSettings: Settings = { theme: 'auto' };

export interface ServeLabEntry {
  id: string;
  date: string;
  serveId: string;
  landings: { x: number; y: number; zone: LandingZone }[];
  target: ServeTarget;
}

/** A match saved by the first version of the app. Shown in the schedule, never changed. */
export interface OldMatch {
  id: string;
  date: string;
  opponentStyle: string;
  lefty?: boolean;
  won: boolean | null;
  score?: string;
  worked: string[];
  didnt: string[];
  note?: string;
}

/** A training session saved by the first version of the app. */
export interface OldLog {
  date: string;
  items?: { done?: boolean; actualMinutes?: number }[];
}

/**
 * Everything the app stores. Profile, coach and settings live in localStorage; the rest in IndexedDB.
 * The keys under "First version" are kept exactly as they were, and go into every backup.
 */
export interface AppData {
  schemaVersion: number;
  settings: Settings;
  coach: CoachProfile | null;
  given: Given[];
  notes: CoachNote[];
  serveLab: ServeLabEntry[];
  dismissed: string[];

  // First version
  profile: Record<string, unknown> | null;
  program: unknown;
  logs: OldLog[];
  overrides: Record<string, string>;
  results: unknown[];
  journal: OldMatch[];
  stagePasses: unknown[];
}

export function emptyData(): AppData {
  return {
    schemaVersion: SCHEMA_VERSION,
    settings: { ...defaultSettings },
    coach: null,
    given: [],
    notes: [],
    serveLab: [],
    dismissed: [],
    profile: null,
    program: null,
    logs: [],
    overrides: {},
    results: [],
    journal: [],
    stagePasses: [],
  };
}

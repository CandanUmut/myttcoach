import type { CoachProfile, Level, Minutes, With } from '../coach/types';
import { emptyData, SCHEMA_VERSION, type AppData } from './schema';

type Migration = (d: Record<string, unknown>) => Record<string, unknown>;

/** The new, shorter profile, read from the first version's profile. The old one stays as it is. */
export function coachFromOld(raw: unknown): CoachProfile | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw as { level?: number; hand?: string; name?: string; setups?: string[]; schedule?: { days?: number[]; length?: number } };
  if (typeof p.level !== 'number' || !p.schedule) return null;
  const setups = p.setups ?? [];
  const w: With = setups.some((s) => s === 'partner' || s === 'multiball') ? 'partner' : setups.includes('robot') ? 'robot' : setups.includes('wall') ? 'alone' : 'none';
  const length = p.schedule.length ?? 60;
  const minutes = ([20, 30, 45, 60, 90] as Minutes[]).reduce((a, b) => (Math.abs(b - length) < Math.abs(a - length) ? b : a));
  const days = (p.schedule.days ?? []).filter((d) => d >= 0 && d <= 6);
  return {
    level: Math.min(5, Math.max(1, Math.round(p.level))) as Level,
    hand: p.hand === 'L' ? 'L' : 'R',
    with: w,
    days: days.length ? [...new Set(days)].sort() : [1, 3, 5],
    minutes,
    ...(p.name ? { name: p.name } : {}),
  };
}

/** migrations[n] upgrades data from version n to n + 1. */
const migrations: Record<number, Migration> = {
  // 0 -> 1: data written before versioning; fill in the new collections
  0: (d) => ({ ...d, journal: d.journal ?? [], serveLab: d.serveLab ?? [], dismissed: d.dismissed ?? [] }),
  // 1 -> 2: learning-stage passes recorded outside sessions
  1: (d) => ({ ...d, stagePasses: d.stagePasses ?? [] }),
  // 2 -> 3: daily lessons. Nothing old is removed or changed.
  2: (d) => ({ ...d, coach: d.coach ?? coachFromOld(d.profile), given: d.given ?? [], notes: d.notes ?? [] }),
};

export function migrate(raw: Record<string, unknown>): AppData {
  let d = { ...raw };
  let v = typeof d.schemaVersion === 'number' ? (d.schemaVersion as number) : 0;
  if (v > SCHEMA_VERSION) throw new Error('This copy is from a newer version of the app.');
  while (v < SCHEMA_VERSION) {
    const m = migrations[v];
    if (m) d = m(d);
    v++;
    d.schemaVersion = v;
  }
  const base = emptyData();
  return { ...base, ...(d as Partial<AppData>), settings: { ...base.settings, ...((d.settings as object) ?? {}) } } as AppData;
}

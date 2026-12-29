import { describe, expect, it } from 'vitest';
import old from '../fixtures/backup-v2.json';
import { coachFromOld, migrate } from '../../src/storage/migrations';
import { fromBackup, toBackup } from '../../src/storage/backup';
import { emptyData, SCHEMA_VERSION } from '../../src/storage/schema';

describe('storage', () => {
  it('data from the first version keeps every key and value', () => {
    const { app: _a, exportedAt: _e, schemaVersion: _s, settings: _t, ...before } = old as Record<string, unknown>;
    const d = migrate(JSON.parse(JSON.stringify({ ...before, schemaVersion: 2, settings: old.settings }))) as unknown as Record<string, unknown>;
    expect(d.schemaVersion).toBe(SCHEMA_VERSION);
    for (const [k, v] of Object.entries(before)) expect(d[k], k).toEqual(v);
    expect(d.coach).toMatchObject({ level: old.profile.level, days: old.profile.schedule.days });
    expect(d.given).toEqual([]);
    expect(d.notes).toEqual([]);
  });
  it('reads the old setup', () => {
    const p = (setups: string[], length = 60) => coachFromOld({ level: 2, hand: 'L', setups, schedule: { days: [5, 1], length } });
    expect(p(['shadow', 'multiball'])).toEqual({ level: 2, hand: 'L', with: 'partner', days: [1, 5], minutes: 60 });
    expect(p(['robot', 'wall'])!.with).toBe('robot');
    expect(p(['wall'])!.with).toBe('alone');
    expect(p([])!.with).toBe('none');
    expect(p([], 75)!.minutes).toBe(60);
    expect(coachFromOld(null)).toBeNull();
  });
  it('an old backup opens, and a new one round-trips', () => {
    const d = fromBackup(JSON.stringify(old));
    expect(d.logs).toHaveLength(old.logs.length);
    expect(fromBackup(toBackup(d, '2027-01-01T10:00:00Z'))).toEqual(d);
  });
  it('refuses a newer version, other files and damaged copies', () => {
    expect(() => migrate({ schemaVersion: SCHEMA_VERSION + 1 })).toThrow(/newer version/);
    expect(() => fromBackup('{"hello":1}')).toThrow(/not a copy/);
    expect(() => fromBackup('nope')).toThrow(/not a copy/);
    expect(() => fromBackup(JSON.stringify({ app: 'third-ball', ...emptyData(), given: null }))).toThrow(/damaged/);
  });
});

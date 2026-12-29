import { migrate } from './migrations';
import type { AppData } from './schema';

export const BACKUP_APP = 'third-ball';

export function toBackup(d: AppData, now: string): string {
  return JSON.stringify({ app: BACKUP_APP, exportedAt: now, ...d }, null, 2);
}

/** Parse and check a backup file. Throws a plain-language error when it isn't ours. */
export function fromBackup(text: string): AppData {
  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('This file is not a copy from this app.');
  }
  if (!raw || typeof raw !== 'object' || raw.app !== BACKUP_APP) throw new Error('This file is not a copy from this app.');
  const { app: _a, exportedAt: _e, ...rest } = raw;
  void _a;
  void _e;
  const d = migrate(rest);
  if (raw.profile && !d.coach) throw new Error('This copy looks damaged. The profile is not complete.');
  if (d.coach && !Array.isArray(d.coach.days)) throw new Error('This copy looks damaged. The profile is not complete.');
  if (!Array.isArray(d.logs) || !Array.isArray(d.given) || !Array.isArray(d.notes)) throw new Error('This copy looks damaged. The training list is missing.');
  return d;
}

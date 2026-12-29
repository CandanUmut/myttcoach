import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const coach = { level: 3, hand: 'R', with: 'partner', days: [0, 1, 2, 3, 4, 5, 6], minutes: 60 };

async function start(page: Page, c: object = coach, date = '2027-01-06') {
  await page.clock.setFixedTime(new Date(`${date}T17:00:00`));
  await page.goto('./');
  await page.evaluate((x) => localStorage.setItem('thirdball:v1', JSON.stringify({ schemaVersion: 3, coach: x, settings: { theme: 'light' } })), c);
  await page.reload();
}

test('new player: one page, one button, and the lesson is there', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-01-06T17:00:00')); // a Wednesday
  await page.goto('./');
  await page.getByRole('button', { name: 'Show my lesson' }).click();
  await expect(page.getByRole('alert')).toHaveText('Pick your level first.');
  await page.getByRole('radio', { name: /Beginner/ }).click();
  await page.getByRole('button', { name: 'Show my lesson' }).click();
  await expect(page.getByRole('heading', { name: 'The forehand', level: 1 })).toBeVisible();
  await expect(page.getByText('Lesson 1 of 3')).toBeVisible();
  // the whole lesson is on this page, with nothing to tap
  for (const t of ['Warm up', 'Learn it', 'Make it steady', 'Game', 'Cool down', 'If it goes wrong', 'Tell your coach']) await expect(page.getByRole('heading', { name: t })).toBeVisible();
  // reload: the same lesson
  await page.reload();
  await expect(page.getByRole('heading', { name: 'The forehand', level: 1 })).toBeVisible();
});

test('the next training day brings the next lesson without any question', async ({ page }) => {
  await start(page, { ...coach, level: 1, days: [3, 5] });
  await expect(page.getByText('Lesson 1 of 3')).toBeVisible();
  await page.clock.setFixedTime(new Date('2027-01-07T17:00:00'));
  await page.reload();
  await expect(page.getByRole('heading', { name: 'No training today' })).toBeVisible();
  await page.clock.setFixedTime(new Date('2027-01-08T17:00:00'));
  await page.reload();
  await expect(page.getByText('Lesson 2 of 3')).toBeVisible();
});

test('tell your coach: the answer, the change and undo', async ({ page }) => {
  await start(page);
  await page.getByRole('textbox', { name: 'Tell your coach' }).fill('My backhand was bad');
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByText('I added extra backhand: tomorrow.')).toBeVisible();
  await page.getByRole('link', { name: /Tomorrow/ }).click();
  await expect(page.getByRole('heading', { name: 'Extra: backhand' })).toBeVisible();
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await page.getByRole('button', { name: 'Undo' }).click();
  await page.getByRole('link', { name: /Tomorrow/ }).click();
  await expect(page.getByRole('heading', { name: 'Extra: backhand' })).toHaveCount(0);
});

test('the plan of the day is one line: it stays in view and jumps to a part', async ({ page }) => {
  await start(page);
  const plan = page.getByRole('navigation', { name: 'Today’s plan' });
  await expect(plan.getByRole('button').first()).toHaveAttribute('aria-current', 'step');
  const game = plan.getByRole('button', { name: /^Game/ });
  await game.click();
  await expect(game).toHaveAttribute('aria-current', 'step');
  await expect(plan).toBeInViewport();
  await expect(page.getByRole('heading', { name: 'Game' })).toBeInViewport();
});

test('Back closes the 3D move, and a look at Moves does not lose the place', async ({ page }) => {
  await start(page);
  await page.getByRole('button', { name: 'See the move' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Forehand topspin against backspin', level: 1 })).toBeAttached();
  await page.getByRole('button', { name: 'See the move' }).click();
  await page.getByRole('button', { name: 'Close' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.waitForTimeout(400);
  await page.evaluate(() => scrollTo(0, 900));
  await page.waitForTimeout(200);
  await page.getByRole('link', { name: 'Moves' }).click();
  await expect(page.getByRole('heading', { name: 'Moves', level: 1 })).toBeVisible();
  await page.getByRole('link', { name: 'Today' }).click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(800);
});

test('change only today', async ({ page }) => {
  await start(page);
  await page.getByRole('button', { name: 'Change today' }).click();
  await page.getByRole('radio', { name: 'No table' }).click();
  await page.getByRole('radio', { name: '30' }).click();
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByText('30 minutes · without a table')).toBeVisible();
  await expect(page.getByText('Tomorrow · 60 minutes')).toBeVisible();
});

test('schedule and moves', async ({ page }) => {
  await start(page);
  await page.getByRole('link', { name: 'Schedule' }).click();
  await expect(page.getByRole('heading', { name: 'This week' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Next week' })).toBeVisible();
  await page.getByRole('link', { name: 'Moves' }).click();
  await page.getByRole('link', { name: /Forehand drive/ }).click();
  await expect(page.getByRole('heading', { name: 'How to do it' })).toBeVisible();
  await expect(page.locator('.viewer canvas')).toBeVisible({ timeout: 20_000 });
});

test('a player from the first version keeps everything', async ({ page }) => {
  const old = JSON.parse(readFileSync('tests/fixtures/backup-v2.json', 'utf8'));
  await page.clock.setFixedTime(new Date('2027-01-06T17:00:00'));
  await page.goto('./');
  // write the data exactly where the first version kept it
  await page.evaluate(async (o) => {
    localStorage.setItem('thirdball:v1', JSON.stringify({ schemaVersion: 2, profile: o.profile, settings: o.settings }));
    const db = await new Promise<IDBDatabase>((ok, no) => {
      const r = indexedDB.open('thirdball');
      r.onupgradeneeded = () => r.result.createObjectStore('data');
      r.onsuccess = () => ok(r.result);
      r.onerror = () => no(r.error);
    });
    const tx = db.transaction('data', 'readwrite');
    for (const k of ['program', 'logs', 'overrides', 'results', 'journal', 'stagePasses']) tx.objectStore('data').put(o[k], k);
    await new Promise((ok) => (tx.oncomplete = ok));
    db.close();
  }, old);
  await page.reload();
  await expect(page.getByText('Think of one thing')).toBeVisible();
  await page.goto('./#/schedule');
  await expect(page.getByText(`${old.logs.length} sessions`)).toBeVisible();
  await page.goto('./#/settings');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save a copy' }).click()]);
  const saved = JSON.parse(readFileSync(await dl.path(), 'utf8'));
  for (const k of ['profile', 'program', 'logs', 'results']) expect(saved[k], k).toEqual(old[k]);
  // delete everything, then open the saved copy
  await page.getByRole('button', { name: 'Delete everything' }).click();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Show my lesson' })).toBeVisible();
  await page.locator('input[type=file]').setInputFiles({ name: 'copy.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(saved)) });
  await expect(page.getByText('Think of one thing')).toBeVisible();
});

test('works offline after the first visit', async ({ page, context }) => {
  await start(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForTimeout(1500);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText('Think of one thing')).toBeVisible();
  await page.goto('./#/moves/fh-drive');
  await expect(page.locator('.viewer canvas')).toBeVisible({ timeout: 20_000 });
});

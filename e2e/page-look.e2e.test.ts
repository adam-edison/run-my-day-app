import { createAccount } from './_fixtures/account';
import { readFocusRingColor, readPageLook } from './_fixtures/look';
import { addRoutine, addTask } from './_fixtures/routine-run';
import { readTaskListRows } from './_fixtures/task-list-rows';
import { expect, test } from './_fixtures/test-with-server';

const themes = [
  {
    colorScheme: 'light',
    bar: 'rgb(251, 247, 239)',
    rows: ['rgb(255, 253, 248)', 'rgb(249, 244, 233)'],
    focus: 'rgb(135, 81, 0)',
  },
  {
    colorScheme: 'dark',
    bar: 'rgb(61, 61, 61)',
    rows: ['rgb(51, 51, 51)', 'rgb(67, 67, 67)'],
    focus: 'rgb(220, 197, 145)',
  },
] as const;

test.describe('the look of every page', () => {
  test('shows the bars, the rows, and the focus ring in the colors of the design in both themes', async ({
    page,
  }) => {
    const list = page.getByRole('list', { name: 'Tasks', exact: true });
    await createAccount(page, 'page-look-colors@example.com');
    await addTask(page, { title: 'Pay rent' });
    await addTask(page, { title: 'Water plants' });
    await page.reload();
    await expect(list.getByRole('link')).toHaveCount(2);

    for (const { colorScheme, bar, rows, focus } of themes) {
      await page.emulateMedia({ colorScheme });
      await expect(page.getByRole('tablist', { name: 'Areas' })).toHaveCSS('background-color', bar);
      expect((await readTaskListRows(list)).colors).toEqual(rows);
      await page.getByRole('button', { name: 'Search tasks' }).focus();
      await page.keyboard.press('Tab');
      await expect(page.getByRole('button', { name: 'More', exact: true })).toBeFocused();
      expect(await readFocusRingColor(page)).toBe(focus);
    }
  });

  test('has no glow, no corner larger than 8 pixels, and nothing outside the screen on each page', async ({
    page,
  }) => {
    const plain = {
      glowCount: 0,
      textsOutside: [],
      isPageInsideScreenWidth: true,
    };
    await page.goto('/sign-in');
    await expect(page.getByRole('form', { name: 'Sign in' })).toBeVisible();
    expect(await readPageLook(page)).toMatchObject(plain);
    expect((await readPageLook(page)).largestCorner).toBeLessThanOrEqual(8);

    await createAccount(page, 'page-look@example.com');
    const task = await addTask(page, { title: 'Water plants' });
    const routineId = await addRoutine(page, 'Morning routine', [task]);
    const pages = [
      { path: '/tasks', shown: page.getByRole('link', { name: 'Water plants' }) },
      { path: `/tasks/${task.id}`, shown: page.getByRole('form', { name: 'Edit task' }) },
      { path: '/routines', shown: page.getByRole('link', { name: 'Morning routine' }) },
      { path: `/routines/${routineId}`, shown: page.getByLabel('Name', { exact: true }) },
      { path: '/history', shown: page.getByRole('listitem').first() },
      { path: '/library', shown: page.getByRole('tab', { name: 'Library' }) },
      { path: '/settings', shown: page.getByRole('button', { name: 'Day starts at' }) },
      { path: '/settings/music-library', shown: page.getByRole('button', { name: 'Add folder' }) },
    ];

    for (const { path, shown } of pages) {
      await page.goto(path);
      await expect(shown).toBeVisible();
      const look = await readPageLook(page);
      expect(look, path).toMatchObject(plain);
      expect(look.largestCorner, path).toBeLessThanOrEqual(8);
    }
  });
});

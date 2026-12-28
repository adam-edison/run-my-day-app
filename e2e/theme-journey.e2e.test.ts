import { chooseFromAccountMenu, createAccount } from './_fixtures/account';
import { dayFromToday, toIsoDate } from './_fixtures/dates';
import { dueRow } from './_fixtures/detail-rows';
import { dueDateDialog } from './_fixtures/due';
import { chooseInEditorMenu } from './_fixtures/editor-menu';
import { keptRunControls } from './_fixtures/kept-run';
import { readFocusRingColor } from './_fixtures/look';
import { notesRow, openNotesPage } from './_fixtures/notes-page';
import { addRoutine, addTask, openRunSteps, startRoutine } from './_fixtures/routine-run';
import { readShownStyle } from './_fixtures/run-screen';
import { checkScreen } from './_fixtures/screen-fit';
import { pageBackgrounds, readPageBackground } from './_fixtures/screenshots';
import { openTask } from './_fixtures/step-groups';
import { readTaskListRows } from './_fixtures/task-list-rows';
import { expect, test } from './_fixtures/test-with-server';
import {
  chooseDarkForEveryPage,
  expectDeviceThemes,
  expectThemesWhileQueryIsRead,
  readBackground,
  recordSharedThemeQueries,
} from './_fixtures/theme';

const themes = [
  {
    colorScheme: 'light',
    height: 240,
    page: 'rgb(251, 247, 239)',
    surface: 'rgb(255, 253, 248)',
    ink: 'rgb(42, 33, 22)',
    softInk: 'rgb(116, 103, 79)',
    late: 'rgb(168, 50, 31)',
    accent: 'rgb(226, 163, 59)',
    onAccent: 'rgb(42, 33, 22)',
    stripe: 'rgb(249, 244, 233)',
    currentRow: 'rgb(251, 238, 219)',
    focus: 'rgb(135, 81, 0)',
  },
  {
    colorScheme: 'dark',
    height: 659,
    page: 'rgb(61, 61, 61)',
    surface: 'rgb(51, 51, 51)',
    ink: 'rgb(216, 216, 214)',
    softInk: 'rgb(176, 176, 174)',
    late: 'rgb(237, 185, 174)',
    accent: 'rgb(205, 175, 110)',
    onAccent: 'rgb(38, 36, 32)',
    stripe: 'rgb(67, 67, 67)',
    currentRow: 'rgb(72, 68, 59)',
    focus: 'rgb(220, 197, 145)',
  },
] as const;

test('the open app follows the theme of the device, and shows a task and a run in the colors of the design', async ({
  page,
}) => {
  test.setTimeout(90_000);
  const dialog = dueDateDialog(page);
  const setDate = dialog.getByRole('button', { name: 'Set date' });
  await recordSharedThemeQueries(page);

  await test.step('the sign-in page follows the theme of the device', async () => {
    await page.goto('/sign-in');
    await expect(page.getByRole('form', { name: 'Sign in' })).toBeVisible();
    await expectDeviceThemes(page);
  });

  await createAccount(page, 'theme-journey@example.com');
  const late = { date: toIsoDate(dayFromToday(-3)), time: null, isOptional: false };
  const task = await addTask(page, { title: 'Pay rent', due: late, status: 'ready' });

  await test.step('eight changes of the theme, each right after the height changes', async () => {
    await chooseFromAccountMenu(page, 'Settings');
    await expect(page.getByText('Day starts at 04:00')).toBeVisible();
    for (let round = 1; round <= 8; round += 1) {
      for (const { height, colorScheme } of themes) {
        await page.setViewportSize({ width: 393, height });
        await page.emulateMedia({ colorScheme });
        await expect
          .poll(() => readPageBackground(page), { timeout: 3000 })
          .toBe(pageBackgrounds[colorScheme]);
      }
    }
  });

  await test.step('Dark in the settings colors every page, and System follows the device again', () =>
    chooseDarkForEveryPage(page));

  await test.step('eight changes of the theme, while other code keeps reading the shared theme query', async () => {
    await expect(page.getByText('Day starts at 04:00')).toBeVisible();
    await expectThemesWhileQueryIsRead(page);
  });

  await checkScreen(page, 'the Calendar page that names missing server settings', async () => {
    await page.getByRole('link', { name: /^Calendar/ }).click();
    await expect(page.getByText(/CALENDAR_TOKEN_ENCRYPTION_KEY/)).toBeVisible();
  });

  await addTask(page, { title: 'Water plants', status: 'ready' });

  for (const { colorScheme, ...colors } of themes) {
    await test.step(`the Tasks page in the ${colorScheme} colors`, async () => {
      const list = page.getByRole('list', { name: 'Tasks', exact: true });
      await page.emulateMedia({ colorScheme });
      await page.goto('/tasks');
      await expect(list.getByRole('link')).toHaveCount(2);
      const bar = page.getByRole('tablist', { name: 'Areas' });
      await expect(bar).toHaveCSS('background-color', colors.page);
      expect((await readTaskListRows(list)).colors).toEqual([colors.surface, colors.stripe]);
      await page.getByRole('button', { name: 'Search tasks' }).focus();
      await page.keyboard.press('Tab');
      await expect(page.getByRole('button', { name: 'More', exact: true })).toBeFocused();
      expect(await readFocusRingColor(page)).toBe(colors.focus);
    });

    await test.step(`the task page in the ${colorScheme} colors`, async () => {
      await page.emulateMedia({ colorScheme });
      await openTask(page, task);
      expect(await readBackground(page.getByRole('button', { name: 'Undo' }))).toBe(colors.page);
      await expect(page.getByLabel('Title', { exact: true })).toHaveCSS('color', colors.ink);
      expect(await readBackground(notesRow(page))).toBe(colors.surface);
      await expect(notesRow(page).getByText('0 comments')).toHaveCSS('color', colors.softInk);
      await expect(dueRow(page).getByText(/./).last()).toHaveCSS('color', colors.late);
    });

    await test.step(`the due page in the ${colorScheme} colors`, async () => {
      await dueRow(page).click();
      await expect(setDate).toBeVisible();
      expect(await readBackground(dialog.getByRole('button', { name: 'Close' }))).toBe(colors.page);
      expect(await readBackground(setDate)).toBe(colors.accent);
      await expect(setDate.getByText('Set date')).toHaveCSS('color', colors.onAccent);
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
    });

    await test.step(`the red Archive button in the ${colorScheme} colors`, async () => {
      const archive = page.getByRole('button', { name: 'Archive', exact: true });
      await chooseInEditorMenu(page, 'Archive task');
      await expect(archive).toHaveCSS('border-top-color', colors.late);
      await expect(archive.getByText('Archive')).toHaveCSS('color', colors.late);
      await page.getByRole('button', { name: 'Cancel', exact: true }).click();
    });

    await test.step(`the Notes page in the ${colorScheme} colors`, async () => {
      await openNotesPage(page);
      const back = page.getByRole('button', { name: 'Back to the task' });
      expect(await readBackground(back)).toBe(colors.page);
      await expect(page.getByText('No comments yet.')).toHaveCSS('color', colors.softInk);
    });
  }

  await addRoutine(page, 'Morning routine', [task]);
  await startRoutine(page, 'Morning routine');

  for (const { colorScheme, accent, currentRow, focus } of themes) {
    await test.step(`the run in the ${colorScheme} colors`, async () => {
      await page.emulateMedia({ colorScheme });
      await expect
        .poll(() => readShownStyle(keptRunControls(page).done, 'backgroundColor'))
        .toBe(accent);
      const row = (await openRunSteps(page)).locator('[aria-current="step"]');
      expect(await readShownStyle(row, 'backgroundColor')).toBe(currentRow);
      expect(await readShownStyle(row.getByText('Pay rent').first(), 'color')).toBe(focus);
      await page.getByRole('button', { name: 'Back', exact: true }).click();
    });
  }
});

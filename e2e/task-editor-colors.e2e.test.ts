import { createAccount } from './_fixtures/account';
import { dayFromToday, toIsoDate } from './_fixtures/dates';
import { dueRow } from './_fixtures/detail-rows';
import { dueDateDialog } from './_fixtures/due';
import { notesRow, openNotesPage } from './_fixtures/notes-page';
import { addTask } from './_fixtures/routine-run';
import { openTask } from './_fixtures/step-groups';
import { expect, test } from './_fixtures/test-with-server';
import { readBackground } from './_fixtures/theme';

const themes = [
  {
    colorScheme: 'light',
    page: 'rgb(251, 247, 239)',
    surface: 'rgb(255, 253, 248)',
    ink: 'rgb(42, 33, 22)',
    softInk: 'rgb(116, 103, 79)',
    late: 'rgb(168, 50, 31)',
    accent: 'rgb(226, 163, 59)',
    onAccent: 'rgb(42, 33, 22)',
  },
  {
    colorScheme: 'dark',
    page: 'rgb(61, 61, 61)',
    surface: 'rgb(51, 51, 51)',
    ink: 'rgb(216, 216, 214)',
    softInk: 'rgb(176, 176, 174)',
    late: 'rgb(237, 185, 174)',
    accent: 'rgb(205, 175, 110)',
    onAccent: 'rgb(38, 36, 32)',
  },
] as const;

test.describe('the colors of the task editor', () => {
  for (const { colorScheme, ...colors } of themes) {
    test(`shows the task page, the due page, and the Notes page in the ${colorScheme} colors of the design`, async ({
      page,
    }) => {
      const dialog = dueDateDialog(page);
      const setDate = dialog.getByRole('button', { name: 'Set date' });
      await page.emulateMedia({ colorScheme });
      await createAccount(page, `editor-colors-${colorScheme}@example.com`);
      const late = { date: toIsoDate(dayFromToday(-3)), time: null, isOptional: false };
      await openTask(page, await addTask(page, { title: 'Pay rent', due: late, status: 'ready' }));

      expect(await readBackground(page.getByRole('button', { name: 'Undo' }))).toBe(colors.page);
      await expect(page.getByLabel('Title', { exact: true })).toHaveCSS('color', colors.ink);
      expect(await readBackground(notesRow(page))).toBe(colors.surface);
      await expect(notesRow(page).getByText('0 comments')).toHaveCSS('color', colors.softInk);
      await expect(dueRow(page).getByText(/./).last()).toHaveCSS('color', colors.late);

      await dueRow(page).click();
      await expect(setDate).toBeVisible();
      expect(await readBackground(dialog.getByRole('button', { name: 'Close' }))).toBe(colors.page);
      expect(await readBackground(dialog.getByRole('group', { name: 'Calendar' }))).toBe(
        colors.surface
      );
      expect(await readBackground(setDate)).toBe(colors.accent);
      await expect(setDate.getByText('Set date')).toHaveCSS('color', colors.onAccent);
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();

      await openNotesPage(page);
      const back = page.getByRole('button', { name: 'Back to the task' });
      expect(await readBackground(back)).toBe(colors.page);
      await expect(page.getByText('No comments yet.')).toHaveCSS('color', colors.softInk);
      const pageName = page.getByRole('heading', { name: 'Notes and comments' });
      await expect(pageName).toHaveCSS('color', colors.ink);
    });
  }
});

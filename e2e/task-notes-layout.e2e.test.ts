import { fillNewAccount } from './_fixtures/account';
import { isEachInside } from './_fixtures/boxes';
import { readNotesLayout } from './_fixtures/notes-layout';
import { addAndOpenTask } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

const laidOut = {
  isDueAboveNotes: true,
  isNotesAboveSteps: true,
  areNotesInsideForm: true,
  isPageInsideScreenWidth: true,
};

test.describe('task notes layout', () => {
  for (const viewport of [
    { width: 1280, height: 800 },
    { width: 393, height: 659 },
  ]) {
    test(`lays out short and long notes at ${viewport.width} by ${viewport.height}`, async ({
      page,
    }) => {
      const account = {
        name: 'Ada',
        email: `notes-layout-${viewport.width}@example.com`,
        password: 'a-long-test-password',
      };
      const form = page.getByRole('form', { name: 'Edit task' });
      const title = form.getByLabel('Title', { exact: true });
      const field = page.getByPlaceholder('Write notes in Markdown');
      const notes = page.getByRole('region', { name: 'Notes' });
      const longLink = `https://example.com/${'a'.repeat(160)}`;
      const longNotes = [
        `# ${'Replace the kitchen sink washer and check the trap for leaks '.repeat(3)}`,
        '',
        `[${longLink}](${longLink})`,
        '',
        ...Array.from({ length: 12 }, (_, index) => `- Part ${index + 1} ${'word '.repeat(12)}`),
        '',
        '<details>',
        '<summary>Old part numbers from the last three repairs of this sink</summary>',
        '',
        ...Array.from({ length: 8 }, (_, index) => `WX-${index} ${'note '.repeat(15)}`),
        '</details>',
      ].join('\n');
      await page.setViewportSize(viewport);

      await page.goto('/create-account');
      await fillNewAccount(page, account);
      await page.getByRole('button', { name: 'Create account' }).click();
      await addAndOpenTask(page, 'Fix the sink');

      await field.fill('Buy a washer');
      expect(await readNotesLayout(page, field)).toEqual(laidOut);
      await title.click();
      await expect(notes.getByText('Buy a washer')).toBeVisible();
      expect(await readNotesLayout(page, notes)).toEqual(laidOut);

      await page.getByRole('button', { name: 'Edit notes' }).click();
      await field.fill(longNotes);
      expect(
        await field.evaluate(
          element => element.getBoundingClientRect().height >= element.scrollHeight - 1
        )
      ).toBe(true);
      expect(await readNotesLayout(page, field)).toEqual(laidOut);

      await title.click();
      await notes.getByRole('button', { name: /^Old part numbers/ }).click();
      await expect(notes.getByText(/^WX-7/)).toBeVisible();
      expect(await readNotesLayout(page, notes)).toEqual(laidOut);
      expect(await isEachInside(notes.getByRole('link'), notes)).toBe(true);
    });
  }
});

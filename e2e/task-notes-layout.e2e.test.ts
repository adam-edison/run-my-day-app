import { fillNewAccount } from './_fixtures/account';
import { isEachInside } from './_fixtures/boxes';
import { readNotesLayout } from './_fixtures/notes-layout';
import { openNotesPage } from './_fixtures/notes-page';
import { addAndOpenTask, openPlan } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

const laidOut = {
  isHeadingAboveNotes: true,
  areNotesAboveComments: true,
  areNotesInsidePage: true,
  isPageInsideScreenWidth: true,
};

test.describe('task notes layout', () => {
  test('lays out short and long notes', async ({ page }) => {
    const account = {
      name: 'Ada',
      email: 'notes-layout@example.com',
      password: 'a-long-test-password',
    };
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

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await openPlan(page);
    await addAndOpenTask(page, 'Fix the sink');
    await openNotesPage(page);

    await field.fill('Buy a washer');
    expect(await readNotesLayout(page, field)).toEqual(laidOut);
    await field.press('Escape');
    await expect(notes.getByText('Buy a washer')).toBeVisible();
    expect(await readNotesLayout(page, notes)).toEqual(laidOut);

    await notes.click({ position: { x: 4, y: 4 } });
    await field.fill(longNotes);
    expect(
      await field.evaluate(
        element => element.getBoundingClientRect().height >= element.scrollHeight - 1
      )
    ).toBe(true);
    expect(await readNotesLayout(page, field)).toEqual(laidOut);

    await field.press('Escape');
    await notes.getByRole('button', { name: /^Old part numbers/ }).click();
    await expect(notes.getByText(/^WX-7/)).toBeVisible();
    expect(await readNotesLayout(page, notes)).toEqual(laidOut);
    expect(await isEachInside(notes.getByRole('link'), notes)).toBe(true);
  });
});

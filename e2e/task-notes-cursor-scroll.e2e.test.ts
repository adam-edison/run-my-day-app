import { fillNewAccount } from './_fixtures/account';
import { readBox } from './_fixtures/boxes';
import { clickBeforeCharacter, readCaret } from './_fixtures/notes-cursor';
import { openNotesPage } from './_fixtures/notes-page';
import { addAndOpenTask, openPlan } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.describe('task notes cursor scrolling', () => {
  test('shows the line with the cursor after a click on the last line of long notes', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'notes-cursor-long@example.com',
      password: 'a-long-test-password',
    };
    const markdown = [
      '## Parts',
      '',
      ...Array.from({ length: 30 }, (_, index) => `Line ${index} ${'word '.repeat(10)}`),
      '',
      'Last line here',
    ].join('\n');
    const field = page.getByPlaceholder('Write notes in Markdown');
    const notes = page.getByRole('region', { name: 'Notes' });
    const bottomBar = page.getByRole('tablist', { name: 'Areas' });

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await openPlan(page);
    await addAndOpenTask(page, 'Fix the sink');
    await openNotesPage(page);
    await field.click();
    await field.fill(markdown);
    await field.press('Escape');
    const lastLine = notes.getByText('Last line here');
    await lastLine.scrollIntoViewIfNeeded();
    await clickBeforeCharacter(lastLine, 5);

    await expect(field).toBeFocused();
    expect(await readCaret(field)).toBe(markdown.indexOf('Last ') + 5);
    const fieldBox = await readBox(field);
    expect(fieldBox.y + fieldBox.height).toBeLessThanOrEqual((await readBox(bottomBar)).y);
    expect(fieldBox.y + fieldBox.height).toBeGreaterThan(0);
  });
});

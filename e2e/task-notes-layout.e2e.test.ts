import { fillNewAccount } from './_fixtures/account';
import { isEachInside } from './_fixtures/boxes';
import {
  isSectionBarLaidOut,
  readNoteHeadersLayout,
  readNotesLayout,
} from './_fixtures/notes-layout';
import { openNotesPage } from './_fixtures/notes-page';
import { addAndOpenTask, openPlan } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

const laidOut = {
  isHeadingAboveNotes: true,
  areNotesAboveComments: true,
  areNotesInsidePage: true,
  isPageInsideScreenWidth: true,
};

const headersLaidOut = { isEachArrowLeftOfText: true, isEachArrowBesideFirstLine: true };

test.describe('task notes layout', () => {
  test('lays out short notes, and long notes with every header expanded and collapsed', async ({
    page,
  }) => {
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
      `## ${'Old part numbers from the last three repairs of this sink '.repeat(3)}`,
      '',
      ...Array.from({ length: 8 }, (_, index) => `WX-${index} ${'note '.repeat(15)}`),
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
    await expect(notes.getByText(/^WX-0/)).toBeVisible();
    expect(await readNotesLayout(page, notes)).toEqual(laidOut);
    expect(await isEachInside(notes.getByRole('link'), notes)).toBe(true);
    expect(await isEachInside(notes.getByRole('button'), notes)).toBe(true);
    expect(await readNoteHeadersLayout(notes)).toEqual(headersLaidOut);
    expect(
      await isSectionBarLaidOut(page, ['Collapse all headers of the notes', 'Add image'])
    ).toBe(true);

    await page.getByRole('button', { name: 'Collapse all headers of the notes' }).click();
    await expect(notes.getByRole('button')).toHaveCount(1);
    expect(await readNotesLayout(page, notes)).toEqual(laidOut);
    expect(await readNoteHeadersLayout(notes)).toEqual(headersLaidOut);
  });
});

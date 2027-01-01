import { fillNewAccount } from './_fixtures/account';
import { isAbove, isEachInside } from './_fixtures/boxes';
import { clickBeforeCharacter, moveCaret } from './_fixtures/notes-cursor';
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
  test('lays out short notes, and long notes with every header expanded and collapsed, and shows the place where editing ended', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'notes-layout@example.com',
      password: 'a-long-test-password',
    };
    const field = page.getByPlaceholder('Write notes in Markdown');
    const notes = page.getByRole('region', { name: 'Notes' });
    const sectionHeading = page.getByRole('heading', { name: 'Notes', exact: true });
    const longLink = `https://example.com/${'a'.repeat(160)}`;
    const shops = Array.from({ length: 40 }, (_, index) => `Shop ${index + 1}`);
    const linkList = `Shops\n\n${shops.map(shop => `- [${shop}](https://example.com)`).join('\n')}`;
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

    await field.fill('Buy a washer\nCheck the trap');
    expect(await readNotesLayout(page, field)).toEqual(laidOut);
    await field.press('Escape');
    await expect(notes.getByText('Buy a washer')).toBeVisible();
    expect(await readNotesLayout(page, notes)).toEqual(laidOut);
    expect(await isAbove(notes.getByText(/^Buy a washer$/), notes.getByText(/^Check/))).toBe(true);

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
    expect(await isAbove(notes.getByText(/^WX-0/), notes.getByText(/^WX-1/))).toBe(true);
    expect(await isEachInside(notes.getByRole('link'), notes)).toBe(true);
    expect(await isEachInside(notes.getByRole('button'), notes)).toBe(true);
    expect(await readNoteHeadersLayout(notes)).toEqual(headersLaidOut);
    await expect(notes.getByText(/^WX-0/)).toBeInViewport();
    await page.mouse.wheel(0, -5000);
    await expect(sectionHeading).toBeInViewport();
    expect(
      await isSectionBarLaidOut(page, ['Collapse all headers of the notes', 'Add image'])
    ).toBe(true);

    await page.getByRole('button', { name: 'Collapse all headers of the notes' }).click();
    await expect(notes.getByRole('button')).toHaveCount(1);
    expect(await readNotesLayout(page, notes)).toEqual(laidOut);
    expect(await readNoteHeadersLayout(notes)).toEqual(headersLaidOut);

    await notes.getByRole('button').click();
    await clickBeforeCharacter(notes.getByText(/^Part 9/), 6);
    await field.pressSequentially('X');
    await page.mouse.wheel(0, -5000);
    await expect(sectionHeading).toBeInViewport();
    await field.press('Escape');
    await expect(notes.getByText(/^WX-7/)).toBeVisible();
    await expect(notes.getByText(/^Part 9X/)).toBeInViewport({ ratio: 1 });
    await expect(sectionHeading).not.toBeInViewport();

    await clickBeforeCharacter(notes.getByText(/^Part 9X/), 7);
    await moveCaret(field, 'end');
    await field.pressSequentially(' and glue');
    await page.mouse.wheel(0, -5000);
    await sectionHeading.click();
    await expect(field).toHaveCount(0);
    await expect(notes.getByText(/and glue$/)).toBeInViewport({ ratio: 1 });

    const firstHeader = notes.getByRole('button').first();
    await firstHeader.focus();
    await page.keyboard.press('Enter');
    await expect(firstHeader).toHaveAttribute('aria-expanded', 'false');
    await page.keyboard.press('Space');
    await expect(firstHeader).toHaveAttribute('aria-expanded', 'true');
    await expect(field).toHaveCount(0);

    await notes.click({ position: { x: 4, y: 4 } });
    await moveCaret(field, 'start');
    await field.press('Escape');
    await expect(firstHeader).toBeInViewport();

    await notes.click({ position: { x: 4, y: 4 } });
    await field.fill(linkList);
    await page.mouse.wheel(0, -5000);
    await expect(sectionHeading).toBeInViewport();
    await field.press('Escape');
    await expect(notes.getByRole('link', { name: 'Shop 40' })).toBeInViewport({ ratio: 1 });
  });
});

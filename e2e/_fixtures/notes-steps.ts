import { expect, type Page } from '@playwright/test';

import { readBox } from './boxes';
import { clickBeforeCharacter, endOf, readCaret } from './notes-cursor';
import { commentRows, expectSavedNotes, notesField } from './notes-page';
import { chooseImage, drawImageFile, isImageShown } from './task-images';

const NOTES = [
  '## Parts',
  '',
  '- **Wrench** for the nut',
  '',
  '1. Drain the pipe',
  '',
  'Read the [sink manual](https://example.com/sink) first.',
  '',
  ...Array.from({ length: 30 }, (_, index) => `Line ${index} ${'word '.repeat(10)}`),
  '',
  'Last line here',
].join('\n');

export async function editNotesWhereTheyAreClicked(page: Page): Promise<void> {
  const field = notesField(page);
  const notes = page.getByRole('region', { name: 'Notes' });
  const lastLine = notes.getByText('Last line here');
  const clicks = [
    { text: notes.getByText('Parts', { exact: true }), index: 3, typed: '## Par' },
    { text: notes.getByText('Wrench', { exact: true }), index: 3, typed: '- **Wre' },
    { text: notes.getByText('Drain the pipe'), index: 2, typed: '1. Dr' },
    { text: lastLine, index: 5, typed: 'Last ' },
  ];
  await page.context().route('https://example.com/**', route => route.fulfill({ body: 'Manual' }));
  await notes.click({ position: { x: 4, y: 4 } });
  await field.fill(NOTES);
  await field.press('Escape');

  for (const { text, index, typed } of clicks) {
    await text.scrollIntoViewIfNeeded();
    await clickBeforeCharacter(text, index);
    await expect(field).toBeFocused();
    expect(await readCaret(field)).toBe(endOf(NOTES, typed));

    if (text === lastLine) {
      const box = await readBox(field);
      const bar = await readBox(page.getByRole('tablist', { name: 'Areas' }));
      expect(box.y + box.height).toBeGreaterThan(0);
      expect(box.y + box.height).toBeLessThanOrEqual(bar.y);
    }

    await field.press('Escape');
    await expect(field).toHaveCount(0);
  }

  const tabOpened = page.context().waitForEvent('page');
  await notes.getByRole('link', { name: 'sink manual' }).click();
  const manual = await tabOpened;
  await expect(manual).toHaveURL('https://example.com/sink');
  await manual.close();
  await expect(field).toHaveCount(0);
}

export async function addImagesToNotesAndComment(page: Page): Promise<void> {
  const field = notesField(page);
  const notes = page.getByRole('region', { name: 'Notes' });
  const comments = page.getByRole('group', { name: 'Comments' });
  const light = await drawImageFile(page, 'bike-light.jpg', 'image/jpeg');
  const battery = await drawImageFile(page, 'new-battery.png', 'image/png');
  await notes.click({ position: { x: 4, y: 4 } });
  await field.fill('');
  await field.press('Escape');
  await expect(field).toBeVisible();
  await expect(field).not.toBeFocused();
  await field.fill('Old light');

  await chooseImage(page, page.getByRole('button', { name: 'Add image', exact: true }), light);
  await expect.poll(() => isImageShown(notes, 'bike-light')).toBe(true);
  const saved = page.waitForResponse('**/rpc/taskComments/add');
  await chooseImage(
    page,
    comments.getByRole('button', { name: 'Add image to the comment' }),
    battery
  );
  await saved;
  await expectSavedNotes(page, 'bike-light');
  await page.reload();

  await expect.poll(() => isImageShown(notes, 'bike-light')).toBe(true);
  await expect.poll(() => isImageShown(commentRows(page).first(), 'new-battery')).toBe(true);
}

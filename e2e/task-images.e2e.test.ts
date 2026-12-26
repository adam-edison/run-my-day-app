import { fillNewAccount } from './_fixtures/account';
import { expectSavedNotes, leaveNotesPage, openNotesPage } from './_fixtures/notes-page';
import { chooseImage, drawImageFile, isImageShown } from './_fixtures/task-images';
import { addAndOpenTask, completeAllSteps, openPlan } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.describe('task images', () => {
  test('adds a JPEG to the notes, brings it back with undo after its line is removed, adds a PNG to a comment, shows both after a reload, refuses a large image, and keeps the images on a Done task without Add image', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'task-images@example.com',
      password: 'a-long-test-password',
    };
    const field = page.getByPlaceholder('Write notes in Markdown');
    const notes = page.getByRole('region', { name: 'Notes' });
    const comments = page.getByRole('group', { name: 'Comments' });
    const notesAddImage = page.getByRole('button', { name: 'Add image', exact: true });
    const commentAddImage = comments.getByRole('button', { name: 'Add image to the comment' });
    const rows = comments.getByRole('listitem');

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await openPlan(page);
    await addAndOpenTask(page, 'Fix the bike light');
    await openNotesPage(page);
    await field.fill('Old light');

    const bikeLight = await drawImageFile(page, 'bike-light.jpg', 'image/jpeg');
    await chooseImage(page, notesAddImage, bikeLight);
    await expect(notes.getByText('Old light')).toBeVisible();
    await expect.poll(() => isImageShown(notes, 'bike-light')).toBe(true);
    await expectSavedNotes(page, 'bike-light');

    await notes.getByText('Old light').click();
    await field.fill('Old light');
    await field.press('Escape');
    await expect(notes.locator('img[alt="bike-light"]')).toHaveCount(0);
    await leaveNotesPage(page);
    await expect(page.getByText('All changes saved')).toBeVisible();
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await openNotesPage(page);
    await expect.poll(() => isImageShown(notes, 'bike-light')).toBe(true);

    const newBattery = await drawImageFile(page, 'new-battery.png', 'image/png');
    await chooseImage(page, commentAddImage, newBattery);
    await expect.poll(() => isImageShown(rows.first(), 'new-battery')).toBe(true);

    await page.reload();
    await expect.poll(() => isImageShown(notes, 'bike-light')).toBe(true);
    await expect.poll(() => isImageShown(rows.first(), 'new-battery')).toBe(true);

    const largeImage = {
      name: 'too-large.png',
      mimeType: 'image/png',
      buffer: Buffer.alloc(20 * 1024 * 1024 + 1),
    };
    await chooseImage(page, notesAddImage, largeImage);
    await expect(page.getByText('This image is larger than 20 MB.')).toBeVisible();

    await leaveNotesPage(page);
    await completeAllSteps(page, 'Ready');
    await openNotesPage(page);
    await expect(page.getByRole('button', { name: /^Add image/ })).toHaveCount(0);
    await expect.poll(() => isImageShown(notes, 'bike-light')).toBe(true);
    await expect.poll(() => isImageShown(rows.first(), 'new-battery')).toBe(true);
  });
});

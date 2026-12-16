import { hasNoOverlaps, isInsideScreen } from './_fixtures/boxes';
import { loseNextResponse } from './_fixtures/lost-response';
import { openEmptyRoutine, openTasksPage } from './_fixtures/routines';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

const CREATE_URL = '**/rpc/tasks/create';
const UNCONFIRMED = 'The server did not confirm the new task.';
const PICK_IT = 'Type its title and pick it from the list if it shows.';
const UNCONFIRMED_MESSAGE = `${UNCONFIRMED} ${PICK_IT}`;

test.describe('a routine editor task add whose response is lost', () => {
  test('keeps one task when the same title is added again after the server saved it but its response was lost', async ({
    page,
  }) => {
    const field = page.getByRole('combobox', { name: 'Task title' });
    const message = page.getByText(UNCONFIRMED_MESSAGE);
    const entries = page.getByRole('list', { name: 'Tasks in this routine' }).getByRole('listitem');
    await openEmptyRoutine(page, 'lost-routine-add-same@example.com');

    await loseNextResponse(page, CREATE_URL);
    await field.fill('Pack gym bag');
    await field.press('Enter');
    await expect(message).toBeVisible();
    await expect(field).toHaveValue('Pack gym bag');
    await expect(entries).toHaveCount(0);

    await field.press('Enter');
    await expect(entries).toHaveText([/Pack gym bag/]);
    await expect(field).toHaveValue('');
    await expect(message).toBeHidden();
    await expect(page.getByText('All changes saved')).toBeVisible();

    await page.reload();
    await expect(entries).toHaveText([/Pack gym bag/]);

    await openTasksPage(page);
    await expect(page.getByRole('link', { name: 'Pack gym bag', exact: true })).toHaveCount(1);
  });

  test('adds a new task when the title changes after the server saved the first title but its response was lost', async ({
    page,
  }) => {
    const field = page.getByRole('combobox', { name: 'Task title' });
    const message = page.getByText(UNCONFIRMED_MESSAGE);
    const entries = page.getByRole('list', { name: 'Tasks in this routine' }).getByRole('listitem');
    await openEmptyRoutine(page, 'lost-routine-add-changed@example.com');

    await loseNextResponse(page, CREATE_URL);
    await field.fill('Call the bank');
    await field.press('Enter');
    await expect(message).toBeVisible();
    await field.press('End');
    await field.pressSequentially(' today');
    await field.press('Enter');
    await expect(entries).toHaveText([/Call the bank today/]);
    await expect(page.getByText('All changes saved')).toBeVisible();

    await openTasksPage(page);
    await expect(page.getByRole('link', { name: 'Call the bank', exact: true })).toHaveCount(1);
    await expect(page.getByRole('link', { name: 'Call the bank today', exact: true })).toHaveCount(
      1
    );
  });

  test('adds a second task with the same title after the first add was confirmed', async ({
    page,
  }) => {
    const field = page.getByRole('combobox', { name: 'Task title' });
    const entries = page.getByRole('list', { name: 'Tasks in this routine' }).getByRole('listitem');
    await openEmptyRoutine(page, 'lost-routine-add-confirmed@example.com');

    await field.fill('Pack gym bag');
    await field.press('Enter');
    await expect(entries).toHaveText([/Pack gym bag/]);
    await field.fill('Pack gym bag');
    await field.press('Escape');
    await field.press('Enter');
    await expect(entries).toHaveText([/Pack gym bag/, /Pack gym bag/]);
    await expect(page.getByText('All changes saved')).toBeVisible();

    await openTasksPage(page);
    await expect(page.getByRole('link', { name: 'Pack gym bag', exact: true })).toHaveCount(2);
  });

  for (const size of [
    { width: 1280, height: 800 },
    { width: 393, height: 659 },
  ]) {
    for (const title of [
      'Pack gym bag',
      'Renew the passport and the international driving permit before the trip '.repeat(3).trim(),
    ]) {
      test(`fits the message for a ${title.length}-character unconfirmed title at ${size.width} by ${size.height}`, async ({
        page,
      }) => {
        const field = page.getByRole('combobox', { name: 'Task title' });
        const message = page.getByText(UNCONFIRMED_MESSAGE);
        await page.setViewportSize(size);
        await openEmptyRoutine(page, `lost-routine-add-${size.width}-${title.length}@example.com`);

        await loseNextResponse(page, CREATE_URL);
        await field.fill(title);
        await field.press('Enter');

        await expect(message).toBeVisible();
        await message.scrollIntoViewIfNeeded();
        expect(await isInsideScreen(page, message)).toBe(true);
        expect(hasNoOverlaps([await message.boundingBox(), await field.boundingBox()])).toBe(true);
      });
    }
  }
});

import { hasNoOverlaps, isInsideScreen } from './_fixtures/boxes';
import { loseNextResponse } from './_fixtures/lost-response';
import { openAddPicker, openEmptyRoutine, openTasksPage } from './_fixtures/routines';
import { readTaskTitlesThroughApi, recordOperationIds } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

const CREATE_URL = '**/rpc/tasks/create';
const UNCONFIRMED = 'The server did not confirm the new task.';
const UNCONFIRMED_MESSAGE = `${UNCONFIRMED} Open the field above and press Enter to try again.`;

test.describe('a routine editor task add whose response is lost', () => {
  test('keeps one task when the same title is added again after the server saved it but its response was lost', async ({
    page,
  }) => {
    const field = page.getByRole('combobox', { name: 'Task or routine' });
    const message = page.getByText(UNCONFIRMED_MESSAGE);
    const entries = page
      .getByRole('list', { name: 'Tasks and routines in this routine' })
      .getByRole('listitem');
    await openEmptyRoutine(page, 'lost-routine-add-same@example.com');
    const operationIds = recordOperationIds(page, '/rpc/tasks/create');

    await openAddPicker(page);
    await loseNextResponse(page, CREATE_URL);
    await field.fill('Pack gym bag');
    await field.press('Enter');
    await expect(message).toBeVisible();
    await expect(entries).toHaveCount(0);
    expect(await readTaskTitlesThroughApi(page)).toEqual(['Pack gym bag']);

    await openAddPicker(page);
    await expect(field).toHaveValue('Pack gym bag');
    await field.press('Enter');
    await expect(field).toBeHidden();
    await expect(entries).toHaveText([/Pack gym bag/]);
    expect(operationIds).toHaveLength(2);
    expect(operationIds[1]).toBe(operationIds[0]);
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
    const field = page.getByRole('combobox', { name: 'Task or routine' });
    const message = page.getByText(UNCONFIRMED_MESSAGE);
    const entries = page
      .getByRole('list', { name: 'Tasks and routines in this routine' })
      .getByRole('listitem');
    await openEmptyRoutine(page, 'lost-routine-add-changed@example.com');

    await openAddPicker(page);
    await loseNextResponse(page, CREATE_URL);
    await field.fill('Call the bank');
    await field.press('Enter');
    await expect(message).toBeVisible();
    await openAddPicker(page);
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

  test('adds a second task with the same title after the retry of a lost response was confirmed', async ({
    page,
  }) => {
    const field = page.getByRole('combobox', { name: 'Task or routine' });
    const message = page.getByText(UNCONFIRMED_MESSAGE);
    const entries = page
      .getByRole('list', { name: 'Tasks and routines in this routine' })
      .getByRole('listitem');
    await openEmptyRoutine(page, 'lost-routine-add-confirmed@example.com');

    await openAddPicker(page);
    await loseNextResponse(page, CREATE_URL);
    await field.fill('Pack gym bag');
    await field.press('Enter');
    await expect(message).toBeVisible();
    await openAddPicker(page);
    await field.press('Enter');
    await expect(field).toBeHidden();
    await expect(entries).toHaveText([/Pack gym bag/]);
    await openAddPicker(page);
    await field.fill('Pack gym bag');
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
      test(`fits the message under the field holding a ${title.length}-character title at ${size.width} by ${size.height}`, async ({
        page,
      }) => {
        const opener = page.getByRole('button', { name: /^Add a task or routine/ });
        const message = page.getByText(UNCONFIRMED_MESSAGE);
        await page.setViewportSize(size);
        await openEmptyRoutine(page, `lost-routine-add-${size.width}-${title.length}@example.com`);

        await openAddPicker(page);
        await loseNextResponse(page, CREATE_URL);
        await page.getByRole('combobox', { name: 'Task or routine' }).fill(title);
        await page.keyboard.press('Enter');

        await expect(message).toBeVisible();
        await message.scrollIntoViewIfNeeded();
        expect(await isInsideScreen(page, message)).toBe(true);
        expect(hasNoOverlaps([await message.boundingBox(), await opener.boundingBox()])).toBe(true);
      });
    }
  }
});

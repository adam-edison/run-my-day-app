import { readRoutineListLayout } from './_fixtures/layout';
import { readRoutineHeaderLayout } from './_fixtures/routine-layout';
import { addRoutineThroughApi, addTaskWithStepsThroughApi } from './_fixtures/routines';
import { createAccount } from './_fixtures/service-worker';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

const phone = { width: 393, height: 659 };

const sizes = [phone, { width: 1280, height: 800 }];

const headerLaidOut = {
  arePartsInsideScreenWidth: true,
  arePartsApart: true,
  isHintWhole: true,
};

const listLaidOut = {
  isPageInsideScreenWidth: true,
  areRowsInsideScreenWidth: true,
  areTextsInsideRows: true,
  arePartsApart: true,
};

test.describe('routine editor labels', () => {
  test('names tasks and routines in the empty text, list, add field, and select bar', async ({
    page,
  }) => {
    const editor = page.getByRole('form', { name: 'Edit routine' });
    const field = page.getByRole('combobox', { name: 'Task or routine' });
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    const matches = page.getByRole('listbox', { name: 'Matching tasks and routines' });
    const select = page.getByRole('button', { name: 'Select tasks and routines', exact: true });
    const header = {
      heading: editor.getByText('Tasks and routines', { exact: true }),
      summary: editor.getByText('0 tasks · 0 steps · 0 min', { exact: true }),
      field,
    };
    await createAccount(page, 'routine-labels@example.com');
    await addRoutineThroughApi(page, 'Cleaning routine', []);
    await addRoutineThroughApi(page, 'Morning routine', []);
    await page.goto('/routines');
    await page.getByRole('link', { name: 'Morning routine' }).click();

    await expect(header.heading).toBeVisible();
    await expect(page.getByText('No tasks or routines yet.', { exact: true })).toBeVisible();
    await expect(field).toHaveAttribute('placeholder', 'Add a task or routine, press Enter');
    await expect(page.getByRole('form', { name: 'Add a task or routine' })).toBeVisible();
    await expect(select).toBeDisabled();
    await expect(select).toHaveText('Select');
    for (const size of sizes) {
      await page.setViewportSize(size);
      await expect.poll(() => readRoutineHeaderLayout(page, header)).toEqual(headerLaidOut);
    }
    await page.setViewportSize(phone);

    await field.fill('Shower');
    await field.press('Enter');

    await expect(entries.getByRole('listitem')).toHaveText([/Shower/]);
    await expect(page.getByText('No tasks or routines yet.', { exact: true })).toBeHidden();

    await field.fill('Cleaning');
    await matches.getByRole('option', { name: 'Add Cleaning routine' }).click();

    await expect(entries.getByRole('listitem')).toHaveText([
      /Shower/,
      /Cleaning routine.*Included routine/,
    ]);
    await expect(page.getByText('All changes saved')).toBeVisible();

    await page.reload();

    await expect(entries.getByRole('listitem')).toHaveText([/Shower/, /Cleaning routine/]);

    await select.click();

    await expect(page.getByRole('toolbar', { name: 'Selected tasks and routines' })).toContainText(
      '0 selected'
    );

    await page.getByRole('button', { name: 'Done' }).click();

    await expect(select).toBeVisible();
  });

  test('keeps the heading, summary, hint, and rows apart with long names and an error', async ({
    page,
  }) => {
    const longPart = 'before the early train on the days with a gym class and a long meeting';
    const editor = page.getByRole('form', { name: 'Edit routine' });
    const field = page.getByRole('combobox', { name: 'Task or routine' });
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    const header = {
      heading: editor.getByText('Tasks and routines', { exact: true }),
      summary: editor.getByText('11 tasks · 44 steps · 3 h 40 min', { exact: true }),
      field,
    };
    const list = {
      form: page.getByRole('form', { name: 'Add a task or routine' }),
      rows: entries.getByRole('listitem'),
    };
    await createAccount(page, 'routine-labels-long@example.com');
    const fourSteps = Array.from({ length: 4 }, () => 300);
    const taskIds: string[] = [];
    for (let index = 1; index <= 10; index += 1) {
      taskIds.push(await addTaskWithStepsThroughApi(page, `Task ${index} ${longPart}`, fourSteps));
    }
    const inner = await addRoutineThroughApi(page, `Cleaning routine ${longPart}`, [
      { taskId: taskIds[0] },
    ]);
    const morning = await addRoutineThroughApi(page, 'Morning routine', [
      ...taskIds.slice(1).map(taskId => ({ taskId })),
      { routineId: inner },
      { taskId: taskIds[0] },
    ]);
    await page.goto(`/routines/${morning}`);
    await expect(entries.getByRole('listitem')).toHaveCount(11);

    await field.fill(' ');
    await field.press('Enter');

    await expect(page.getByText('Enter a title.')).toBeVisible();
    for (const size of sizes) {
      await page.setViewportSize(size);
      await expect.poll(() => readRoutineHeaderLayout(page, header)).toEqual(headerLaidOut);
      await expect.poll(() => readRoutineListLayout(page, list)).toEqual(listLaidOut);
    }
  });
});

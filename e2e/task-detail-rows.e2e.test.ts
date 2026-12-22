import { createAccount } from './_fixtures/account';
import { isEachInside, isInsideScreen, isPageInsideScreenWidth } from './_fixtures/boxes';
import { dayFromToday, toIsoDate, toShortDayLabel } from './_fixtures/dates';
import {
  dueRow,
  endsRow,
  readRowPlaces,
  repeatRow,
  toDueRowName,
  toFullDayText,
} from './_fixtures/detail-rows';
import { dueDateDialog, setRepeatCount } from './_fixtures/due';
import { addTask } from './_fixtures/routine-run';
import { dragRow, openTask } from './_fixtures/step-groups';
import {
  addAndOpenTask,
  chooseStatus,
  completeAllSteps,
  completeTaskThroughApi,
} from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('task details in fixed places in the row and in rows of the editor', () => {
  test('keeps each detail of the shortest and the longest row in the same place, and shows the whole title, repeat, and end in the editor', async ({
    page,
  }) => {
    const longTitle =
      'Send the quarterly tax estimate and the supporting receipts to the accountant ' +
      'before the office closes for the holiday';
    const lastYear = dayFromToday(-400);
    const stamps = page.getByRole('link', { name: 'Buy stamps', exact: true });
    const taxes = page.getByRole('link', { name: longTitle, exact: true });
    const title = page.getByLabel('Title', { exact: true });
    await createAccount(page, 'detail-rows-fit@example.com');
    await addTask(page, { title: 'Buy stamps' });
    const longTask = await addTask(page, {
      title: longTitle,
      due: { date: toIsoDate(lastYear), time: '08:00', isOptional: false },
      repeat: {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: {
          frequency: 'weekly',
          interval: 2,
          days: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'],
        },
        ends: { type: 'onDate', date: '2099-12-31' },
      },
    });
    await page.reload();

    await expect(stamps.getByText('No due date', { exact: true })).toBeVisible();
    await expect(stamps.getByText("Doesn't repeat", { exact: true })).toBeVisible();
    await expect(taxes.getByText('until Dec 31 2099', { exact: true })).toBeVisible();
    const shortPlaces = await readRowPlaces(stamps, {
      title: 'Buy stamps',
      due: 'No due date',
      repeat: "Doesn't repeat",
    });
    const longPlaces = await readRowPlaces(taxes, {
      title: longTitle,
      due: `${toShortDayLabel(lastYear)} 08:00`,
      repeat: 'every 2 wks, Mon, Tue, Wed, Thu, Fri, Sat',
    });
    expect(longPlaces).toEqual(shortPlaces);
    await taxes.evaluate(element => element.scrollIntoView({ block: 'center' }));
    expect(await isInsideScreen(page, taxes.getByText('until Dec 31 2099'))).toBe(true);

    await openTask(page, longTask);
    await expect(title).toHaveValue(longTitle);
    expect(await title.evaluate(field => field.scrollHeight <= field.clientHeight + 1)).toBe(true);
    const pill = dueRow(page).getByText(`${toFullDayText(lastYear)}, 08:00`, { exact: true });
    await expect(pill).toBeVisible();
    expect(await pill.evaluate(text => text.scrollHeight <= text.clientHeight)).toBe(true);
    expect(await isEachInside(pill, dueRow(page))).toBe(true);
    await expect(repeatRow(page)).toHaveAccessibleName(
      'Repeat, Every 2 weeks on Monday, Tuesday, Wednesday, Thursday, Friday, and Saturday'
    );
    await expect(endsRow(page)).toHaveAccessibleName('Ends, On December 31, 2099');
    await endsRow(page).scrollIntoViewIfNeeded();
    expect(await isInsideScreen(page, endsRow(page))).toBe(true);
    expect(await isPageInsideScreenWidth(page)).toBe(true);
  });

  test('opens the due date dialog at the due date, the repeat, or the end from its row, returns the focus to that row, and brings back a cleared due date with Undo', async ({
    page,
  }) => {
    const today = dayFromToday(0);
    const dialog = dueDateDialog(page);
    const repeatControl = dialog.getByRole('button', { name: /^Repeat, / });
    const endsControl = dialog.getByRole('button', { name: /^Repeat ends, / });
    await createAccount(page, 'detail-rows-dialog@example.com');
    await addAndOpenTask(page, 'Water the plants');
    await expect(endsRow(page)).toHaveCount(0);

    await repeatRow(page).click();
    await expect(repeatControl).toBeFocused();
    await dialog.getByLabel('Date', { exact: true }).fill(toIsoDate(today));
    await repeatControl.click();
    await page.getByRole('radio', { name: 'Daily' }).click();
    await setRepeatCount(page, 'Never', '3');
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(repeatRow(page)).toBeFocused();
    await expect(endsRow(page)).toHaveAccessibleName('Ends, After 3 times, 3 left');

    await endsRow(page).click();
    await expect(endsControl).toBeFocused();
    await expect(endsControl).toBeInViewport();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(endsRow(page)).toBeFocused();

    await dueRow(page).click();
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dueRow(page)).toBeFocused();

    await page.getByRole('button', { name: 'Clear the due date' }).click();
    await expect(dialog).toBeHidden();
    await expect(dueRow(page)).toHaveAccessibleName('Due, No due date');
    await expect(repeatRow(page)).toHaveAccessibleName("Repeat, Doesn't repeat");
    await expect(endsRow(page)).toHaveCount(0);
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect(dueRow(page)).toHaveAccessibleName(toDueRowName(today));
    await expect(repeatRow(page)).toHaveAccessibleName('Repeat, Daily');
    await expect(endsRow(page)).toHaveAccessibleName('Ends, After 3 times, 3 left');

    await completeAllSteps(page, 'Ready');
    await expect(page.getByRole('group', { name: /^Last done, / })).toHaveAccessibleName(
      `Last done, ${toFullDayText(today)}`
    );
  });

  test('marks a past due date overdue in the row and the editor while the task is Ready, and not while it is Canceled, Done, Archived, or optional', async ({
    page,
  }) => {
    const past = dayFromToday(-3);
    const due = { date: toIsoDate(past), time: null, isOptional: false };
    const rent = page.getByRole('link', { name: 'Pay rent', exact: true });
    const water = page.getByRole('link', { name: 'Drink water', exact: true });
    const taxes = page.getByRole('link', { name: 'File taxes', exact: true });
    const rentOverdue = rent.getByRole('img', { name: /, overdue$/ });
    const saved = page.getByText('All changes saved');
    await createAccount(page, 'detail-rows-overdue@example.com');
    const rentTask = await addTask(page, { title: 'Pay rent', due, status: 'ready' });
    await addTask(page, { title: 'Drink water', due: { ...due, isOptional: true } });
    const doneTask = await addTask(page, { title: 'File taxes', due, status: 'ready' });
    await completeTaskThroughApi(page, doneTask.id);
    const archivedTask = await addTask(page, { title: 'Old report', due, status: 'archived' });
    await page.reload();

    await expect(rentOverdue).toBeVisible();
    await expect(water).toBeVisible();
    await expect(water.getByRole('img', { name: /, overdue$/ })).toHaveCount(0);

    await openTask(page, rentTask);
    await expect(dueRow(page)).toHaveAccessibleName(`${toDueRowName(past)}, overdue`);
    await chooseStatus(page, 'Ready', 'Canceled');
    await expect(saved).toBeVisible();
    await expect(dueRow(page)).toHaveAccessibleName(toDueRowName(past));
    await page.goto('/tasks');
    await page.getByRole('switch', { name: 'Show Done and Canceled tasks' }).click();
    await expect(rent).toBeVisible();
    await expect(rentOverdue).toHaveCount(0);
    await expect(taxes).toBeVisible();
    await expect(taxes.getByRole('img', { name: /, overdue$/ })).toHaveCount(0);

    for (const task of [doneTask, archivedTask]) {
      await openTask(page, task);
      await expect(dueRow(page)).toHaveAccessibleName(toDueRowName(past));
    }

    await openTask(page, rentTask);
    await chooseStatus(page, 'Canceled', 'Ready');
    await expect(saved).toBeVisible();
    await expect(dueRow(page)).toHaveAccessibleName(`${toDueRowName(past)}, overdue`);
  });

  test('edits the title in place on one line with undo and redo, and shows the same step total in the row and the editor after a drag', async ({
    page,
  }) => {
    const title = page.getByLabel('Title', { exact: true });
    const saved = page.getByText('All changes saved');
    const row = page.getByRole('link', { name: 'Water the plants', exact: true });
    await createAccount(page, 'detail-rows-title@example.com');
    const task = await addTask(page, {
      title: 'Water plants',
      steps: [
        { title: 'Fill the can', estimateSeconds: 300 },
        { title: 'Water each pot', estimateSeconds: 600, loopCount: 3 },
      ],
    });
    await openTask(page, task);

    await title.fill('Water\nthe plants');
    await expect(title).toHaveValue('Water the plants');
    await title.press('Enter');
    await expect(title).not.toBeFocused();
    await expect(title).toHaveValue('Water the plants');
    await expect(saved).toBeVisible();
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect(title).toHaveValue('Water plants');
    await page.getByRole('button', { name: 'Redo', exact: true }).click();
    await expect(title).toHaveValue('Water the plants');
    await expect(page.getByRole('heading', { name: 'Water the plants' })).toHaveCount(1);

    await dragRow(page, { name: 'Water each pot', to: 'Fill the can', offset: -20 });
    await expect(page.getByRole('textbox', { name: 'Step 1', exact: true })).toHaveValue(
      'Water each pot'
    );
    await expect(page.getByText('2 steps · 35 min', { exact: true })).toBeVisible();
    await expect(saved).toBeVisible();

    await page.getByRole('button', { name: 'Back' }).click();
    await expect(row.getByText('2 steps · 35 min', { exact: true })).toBeVisible();
  });
});

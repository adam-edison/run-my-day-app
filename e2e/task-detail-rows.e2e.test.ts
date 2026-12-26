import { createAccount } from './_fixtures/account';
import { isEachInside, isInsideScreen, isPageInsideScreenWidth } from './_fixtures/boxes';
import { dayFromToday, toIsoDate, toShortDayLabel } from './_fixtures/dates';
import {
  dueRow,
  endsRow,
  readRowPlaces,
  repeatRow,
  toDueRowName,
  toRowDayText,
} from './_fixtures/detail-rows';
import { dueDateDialog, setRepeatCount, removeRepeat } from './_fixtures/due';
import { addRoutine, addTask } from './_fixtures/routine-run';
import { openTask } from './_fixtures/step-groups';
import { addAndOpenTask, completeAllSteps } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.describe('task details in fixed places in the row of a routine and in rows of the editor', () => {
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
    const shortTask = await addTask(page, { title: 'Buy stamps' });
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
    const routineId = await addRoutine(page, 'Paperwork', [shortTask, longTask]);
    await page.goto(`/routines/${routineId}`);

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
    const pill = dueRow(page).getByText(`${toRowDayText(lastYear)} 08:00`, { exact: true });
    await expect(pill).toBeVisible();
    expect(await pill.evaluate(text => text.scrollHeight <= text.clientHeight)).toBe(true);
    expect(await isEachInside(pill, dueRow(page))).toBe(true);
    await expect(repeatRow(page)).toHaveAccessibleName(
      'Repeat, Every 2 weeks on Mon, Tue, Wed, Thu, Fri, Sat'
    );
    await expect(endsRow(page)).toHaveAccessibleName('Ends, On Dec 31 2099');
    await endsRow(page).scrollIntoViewIfNeeded();
    expect(await isInsideScreen(page, endsRow(page))).toBe(true);
    expect(await isPageInsideScreenWidth(page)).toBe(true);
  });

  test('opens the due date dialog at the due date, the repeat, or the end from its row, returns the focus to that row or to the row that is left, and brings back a cleared due date with Undo', async ({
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
    await page.getByRole('menuitem', { name: 'Daily' }).click();
    await setRepeatCount(page, 'Endless', '3');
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
    await expect(dueRow(page)).toBeFocused();
    await expect(repeatRow(page)).toHaveAccessibleName("Repeat, Doesn't repeat");
    await expect(endsRow(page)).toHaveCount(0);
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect(dueRow(page)).toHaveAccessibleName(toDueRowName(today));
    await expect(repeatRow(page)).toHaveAccessibleName('Repeat, Daily');
    await expect(endsRow(page)).toHaveAccessibleName('Ends, After 3 times, 3 left');

    await completeAllSteps(page, 'Ready');
    await expect(page.getByRole('group', { name: /^Last done, / })).toHaveAccessibleName(
      `Last done, ${toRowDayText(today)}`
    );

    await endsRow(page).click();
    await removeRepeat(page);
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(endsRow(page)).toHaveCount(0);
    await expect(repeatRow(page)).toBeFocused();
  });
});

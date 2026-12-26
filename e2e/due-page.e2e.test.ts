import { hasNoOverlaps, isInsideScreen, readBox } from './_fixtures/boxes';
import {
  chooseCustom,
  chooseInField,
  openDateDialogOnNewTask,
  repeatByBox,
  setRepeatButton,
  unitBox,
} from './_fixtures/custom-repeat';
import { dayFromToday, toIsoDate } from './_fixtures/dates';
import { dueRow, toDueRowName } from './_fixtures/detail-rows';
import { dueDateDialog, dueTimeDialog } from './_fixtures/due';
import { bottomEdge } from './_fixtures/layout';
import { fitting, readPartsFit } from './_fixtures/parts-fit';
import { expect, test } from './_fixtures/test-with-server';

test.describe('the due page', () => {
  test('fills the screen, keeps the days of a six-week month apart, and has Optional under the calendar and Set date at the bottom', async ({
    page,
  }) => {
    const dialog = dueDateDialog(page);
    const calendar = dialog.getByRole('group', { name: 'Calendar' });
    await openDateDialogOnNewTask(page, 'due-page-calendar@example.com', '2027-05-10');

    const box = await readBox(dialog);
    expect(box).toEqual({ x: 0, y: 0, width: 393, height: 659 });
    const days = await calendar.getByRole('button', { name: /, 2027$/ }).all();
    expect(days).toHaveLength(42);
    const dayBoxes = await Promise.all(days.map(day => readBox(day)));
    expect(hasNoOverlaps(dayBoxes)).toBe(true);
    const [first, second] = dayBoxes;
    expect((second?.x ?? 0) - ((first?.x ?? 0) + (first?.width ?? 0))).toBeGreaterThan(0);
    const calendarBox = await readBox(calendar);
    const optionalBox = await readBox(dialog.getByRole('switch', { name: 'Optional' }));
    expect(optionalBox.y).toBeGreaterThanOrEqual(calendarBox.y + calendarBox.height - 1);
    expect(await bottomEdge(dialog.getByRole('button', { name: 'Set date' }))).toBeGreaterThan(620);
    expect(await readPartsFit(dialog)).toEqual(fitting);
    const scrollbarWidth = await calendar.evaluate(element => {
      let middle = element.parentElement;
      while (middle !== null && !['auto', 'scroll'].includes(getComputedStyle(middle).overflowY)) {
        middle = middle.parentElement;
      }
      return middle === null ? 0 : middle.offsetWidth - middle.clientWidth;
    });
    expect(scrollbarWidth).toBe(0);
  });

  test('keeps the parts of every kind of custom repeat apart, with Set repeat at the bottom', async ({
    page,
  }) => {
    const dialog = dueDateDialog(page);
    await openDateDialogOnNewTask(page, 'due-page-custom@example.com', '2027-05-10');
    await chooseCustom(page, "Doesn't repeat");
    const setRepeatBottom = await bottomEdge(setRepeatButton(page));
    expect(setRepeatBottom).toBeGreaterThan(620);

    for (const [from, to] of [
      ['Day', 'Week'],
      ['Week', 'Month'],
      ['Month', 'Year'],
    ] as const) {
      expect(await readPartsFit(dialog)).toEqual(fitting);
      await chooseInField(page, unitBox(page, from), to);
      await expect(unitBox(page, to)).toBeVisible();
    }
    expect(await readPartsFit(dialog)).toEqual(fitting);
    await chooseInField(page, repeatByBox(page, 'By due dates'), 'By completion date');
    await expect(dialog.getByText(/ after completion$/)).toBeVisible();
    expect(await readPartsFit(dialog)).toEqual(fitting);
    await chooseInField(page, repeatByBox(page, 'By completion date'), 'By specific dates');
    await expect(dialog.getByRole('button', { name: /^May 31, 2027/ })).toBeVisible();
    expect(await readPartsFit(dialog)).toEqual(fitting);
    expect(await bottomEdge(setRepeatButton(page))).toBe(setRepeatBottom);
  });

  test('chooses a time on the clock, which stays inside the screen', async ({ page }) => {
    const dialog = dueDateDialog(page);
    const clock = dueTimeDialog(page);
    await openDateDialogOnNewTask(page, 'due-page-clock@example.com', toIsoDate(dayFromToday(1)));
    await dialog.getByRole('button', { name: 'Open the clock' }).click();
    await expect.poll(() => isInsideScreen(page, clock)).toBe(true);
    await clock.getByRole('radio', { name: '17', exact: true }).click();
    await clock.getByRole('radio', { name: '15', exact: true }).click();
    await clock.getByRole('button', { name: 'Set time' }).click();
    await dialog.getByRole('button', { name: 'Set date' }).click();

    await expect(dueRow(page)).toHaveAccessibleName(toDueRowName(dayFromToday(1), '17:15'));
  });
});

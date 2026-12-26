import { hasNoOverlaps, isInsideScreen, isPageInsideScreenWidth } from './_fixtures/boxes';
import {
  setRepeatButton,
  chooseCustom,
  everyField,
  openDateDialogOnNewTask,
} from './_fixtures/custom-repeat';
import { dueDateDialog, setRepeatCount } from './_fixtures/due';
import { expect, test } from './_fixtures/test-with-server';

const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

test.describe('Custom chosen after a repeat preset', () => {
  test('fills the custom fields from each preset on Thursday, January 14, replaces an earlier custom draft, and keeps the end count', async ({
    page,
  }) => {
    const dialog = dueDateDialog(page);
    const unitBox = dialog.getByRole('button', { name: /^Unit, / });
    const checkedDays = dialog.getByRole('checkbox', { checked: true });

    await openDateDialogOnNewTask(page, 'custom-from-preset@example.com', '2027-01-14');
    await dialog.getByRole('button', { name: "Repeat, Doesn't repeat" }).click();
    await page.getByRole('menuitem', { name: 'Weekly on Thursday' }).click();
    await chooseCustom(page, 'Weekly on Thursday');
    await expect(dialog.getByRole('button', { name: 'Repeat by, By due dates' })).toBeVisible();
    await expect(everyField(page)).toHaveValue('1');
    await expect(unitBox).toHaveAccessibleName('Unit, Week');
    await expect(checkedDays).toHaveCount(1);
    await expect(dialog.getByRole('checkbox', { name: 'Thursday' })).toBeChecked();

    await setRepeatButton(page).click();
    await expect(dialog.getByRole('button', { name: 'Repeat, Weekly on Thursday' })).toBeVisible();

    await dialog.getByRole('button', { name: 'Repeat, Weekly on Thursday' }).click();
    await page.getByRole('menuitem', { name: 'Daily' }).click();
    await chooseCustom(page, 'Daily');
    await expect(everyField(page)).toHaveValue('1');
    await expect(unitBox).toHaveAccessibleName('Unit, Day');
    await expect(dialog.getByRole('switch', { name: 'Skip weekends' })).not.toBeChecked();

    await setRepeatButton(page).click();
    await dialog.getByRole('button', { name: 'Repeat, Daily' }).click();
    await page.getByRole('menuitem', { name: 'Every weekday' }).click();
    await chooseCustom(page, 'Every weekday');
    await expect(unitBox).toHaveAccessibleName('Unit, Week');
    await expect(checkedDays).toHaveCount(5);
    for (const day of weekdays.slice(0, 5)) {
      await expect(dialog.getByRole('checkbox', { name: day })).toBeChecked();
    }
    const dayBoxes = weekdays.map(day => dialog.getByRole('checkbox', { name: day }));
    expect(await isPageInsideScreenWidth(page)).toBe(true);
    for (const dayBox of dayBoxes) {
      expect(await isInsideScreen(page, dayBox)).toBe(true);
    }
    expect(hasNoOverlaps(await Promise.all(dayBoxes.map(box => box.boundingBox())))).toBe(true);

    await setRepeatButton(page).click();
    await dialog.getByRole('button', { name: 'Repeat, Every weekday' }).click();
    await page.getByRole('menuitem', { name: 'Monthly on the 14th' }).click();
    await chooseCustom(page, 'Monthly on the 14th');
    await expect(unitBox).toHaveAccessibleName('Unit, Month');
    await expect(dialog.getByRole('button', { name: 'On, On the 14th' })).toBeVisible();

    await setRepeatButton(page).click();
    await dialog.getByRole('button', { name: 'Repeat, Monthly on the 14th' }).click();
    await page.getByRole('menuitem', { name: 'Yearly on January 14' }).click();
    await chooseCustom(page, 'Yearly on January 14');
    await expect(everyField(page)).toHaveValue('1');
    await expect(unitBox).toHaveAccessibleName('Unit, Year');

    await everyField(page).fill('2');
    await setRepeatButton(page).click();
    await expect(dialog.getByRole('button', { name: 'Repeat, Every 2 years' })).toBeVisible();
    await dialog.getByRole('button', { name: 'Repeat, Every 2 years' }).click();
    await page.getByRole('menuitem', { name: 'Weekly on Thursday' }).click();
    await chooseCustom(page, 'Weekly on Thursday');
    await expect(everyField(page)).toHaveValue('1');
    await expect(unitBox).toHaveAccessibleName('Unit, Week');
    await expect(checkedDays).toHaveCount(1);

    await setRepeatButton(page).click();
    await setRepeatCount(page, 'Endless', '3');
    await chooseCustom(page, 'Weekly on Thursday');
    await setRepeatButton(page).click();
    await expect(dialog.getByRole('button', { name: 'Repeat ends, After 3 times' })).toBeVisible();
  });

  test('opens Custom with the keyboard alone after Weekly on Thursday, filled from the preset', async ({
    page,
  }) => {
    const dialog = dueDateDialog(page);
    const repeatBox = dialog.getByRole('button', { name: "Repeat, Doesn't repeat" });

    await openDateDialogOnNewTask(page, 'custom-from-preset-keys@example.com', '2027-01-14');
    await repeatBox.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menuitem', { name: "Doesn't repeat" })).toBeFocused();
    await page.getByRole('menuitem', { name: 'Weekly on Thursday' }).focus();
    await page.keyboard.press('Enter');
    await dialog.getByRole('button', { name: 'Repeat, Weekly on Thursday' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menuitem', { name: 'Weekly on Thursday' })).toBeFocused();
    await page.getByRole('menuitem', { name: 'Custom', exact: true }).focus();
    await page.keyboard.press('Enter');

    await expect(dialog.getByText('Custom repeat', { exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Unit, Week' })).toBeVisible();
    await expect(dialog.getByRole('checkbox', { name: 'Thursday' })).toBeChecked();
    await expect(dialog.getByRole('checkbox', { checked: true })).toHaveCount(1);
  });
});

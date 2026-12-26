import { chooseFromAccountMenu, createAccount } from './_fixtures/account';
import { readChoiceDialogLayout } from './_fixtures/settings-defaults';
import { expect, test } from './_fixtures/test-with-server';
import { readThemeChoiceLayout } from './_fixtures/theme';
import { readTimeZoneListLayout } from './_fixtures/time-zone-layout';

const THEME_FITS = {
  isGroupOnScreen: true,
  areOptionsInsideGroup: true,
  areOptionsApart: true,
  isEachOptionOnOneLine: true,
  isPageInsideScreenWidth: true,
};
const CHOICE_DIALOG_FITS = {
  isDialogInsideScreen: true,
  arePartsInsideDialog: true,
  arePartsApart: true,
  isEachChoiceOnOneLine: true,
  isPageInsideScreenWidth: true,
};
const TIME_ZONES_FIT = {
  isDialogInsideScreen: true,
  areChoicesInsideDialog: true,
  isPageInsideScreenWidth: true,
  choiceLineCounts: [1],
  fieldLineCount: 1,
};

test.describe('settings on a device in New York', () => {
  test.use({ timezoneId: 'America/New_York', colorScheme: 'light' });

  test('fits the theme choice and the First day of the week dialog, and keeps the time zone field and every row of its list on one line', async ({
    page,
  }) => {
    const newYorkLabel = 'Automatic: (GMT-5) Eastern Time - New York City';
    const dark = page.getByRole('group', { name: 'Theme' }).getByRole('button', { name: 'Dark' });
    await createAccount(page, 'settings-fit@example.com');
    await chooseFromAccountMenu(page, 'Settings');
    await expect(dark).toHaveAttribute('aria-pressed', 'false');
    expect(await readThemeChoiceLayout(page)).toEqual(THEME_FITS);

    await dark.click();
    await expect(dark).toHaveAttribute('aria-pressed', 'true');
    expect(await readThemeChoiceLayout(page)).toEqual(THEME_FITS);

    await page.getByRole('button', { name: /^First day of the week, / }).click();
    await expect(page.getByRole('dialog', { name: 'First day of the week' })).toBeVisible();
    await expect
      .poll(() => readChoiceDialogLayout(page, 'First day of the week'))
      .toEqual(CHOICE_DIALOG_FITS);
    await page.getByRole('button', { name: 'Cancel' }).click();

    await page.getByRole('button', { name: 'Time zone' }).click();
    await expect(page.getByRole('radio').first()).toHaveText(newYorkLabel);
    await expect(page.getByRole('radio', { name: newYorkLabel })).toBeChecked();
    expect(await readTimeZoneListLayout(page, newYorkLabel)).toEqual(TIME_ZONES_FIT);
  });
});

test.describe('settings on a device at Etc/GMT+11', () => {
  test.use({ timezoneId: 'Etc/GMT+11' });

  test('wraps only the grey Automatic row of the time zone list, onto a second line', async ({
    page,
  }) => {
    const greyRowLabel = "Automatic: this device's time zone, Etc/GMT+11, is not in the list";
    await createAccount(page, 'grey-time-zone-row@example.com');
    await chooseFromAccountMenu(page, 'Settings');
    await page.getByRole('button', { name: 'Time zone' }).click();

    await expect(page.getByRole('radio').first()).toHaveText(greyRowLabel);
    expect(await readTimeZoneListLayout(page, greyRowLabel)).toEqual({
      ...TIME_ZONES_FIT,
      choiceLineCounts: [2, 1],
    });
  });
});

import { chooseFromAccountMenu, createAccount } from './_fixtures/account';
import { readChoiceDialogLayout } from './_fixtures/settings-defaults';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 390, height: 844 }, timezoneId: 'America/New_York' });

test.describe('default day and time settings', () => {
  test('shows Monday, 4:00, and the automatic time zone on a new account, follows the device again after a fixed time zone, and fits the First day of the week dialog at 1280 by 800 and 393 by 659', async ({
    page,
  }) => {
    const firstDay = page.getByRole('button', { name: /^First day of the week, / });
    const timeZone = page.getByRole('button', { name: /^Time zone, / });
    const automatic = /^Automatic: \(GMT-[45]\) Eastern Time - New York City$/;
    const dialogLaidOut = {
      isDialogInsideScreen: true,
      arePartsInsideDialog: true,
      arePartsApart: true,
      isEachChoiceOnOneLine: true,
      isPageInsideScreenWidth: true,
    };

    await createAccount(page, 'settings-defaults@example.com');
    await chooseFromAccountMenu(page, 'Settings');

    await expect(firstDay).toHaveText('Monday');
    await expect(page.getByRole('button', { name: /^Day starts at, / })).toHaveText('4:00');
    await expect(timeZone).toHaveText(automatic);

    await timeZone.click();
    await page.getByRole('textbox', { name: 'Search time zones' }).fill('coordinated');
    const utcSave = page.waitForResponse('**/rpc/dayAndTime/save');
    await page.getByRole('radio', { name: '(GMT+0) Coordinated Universal Time' }).click();
    await utcSave;
    await page.reload();
    await expect(timeZone).toHaveText('(GMT+0) Coordinated Universal Time');

    await timeZone.click();
    const automaticSave = page.waitForResponse('**/rpc/dayAndTime/save');
    await page.getByRole('radio', { name: automatic }).click();
    await expect(timeZone).toHaveText(automatic);
    await automaticSave;
    await page.reload();
    await expect(timeZone).toHaveText(automatic);

    await page.setViewportSize({ width: 1280, height: 800 });
    await firstDay.click();
    await expect(page.getByRole('dialog', { name: 'First day of the week' })).toBeVisible();
    await expect
      .poll(() => readChoiceDialogLayout(page, 'First day of the week'))
      .toEqual(dialogLaidOut);

    await page.setViewportSize({ width: 393, height: 659 });
    await expect
      .poll(() => readChoiceDialogLayout(page, 'First day of the week'))
      .toEqual(dialogLaidOut);
  });
});

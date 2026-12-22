import { createAccount } from './_fixtures/account';
import { dueDateDialog, dueTimeDialog } from './_fixtures/due';
import { readDueClockLayout } from './_fixtures/due-layout';
import { addAndOpenTask } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';
import { dueRow } from './_fixtures/detail-rows';

test.use({ viewport: { width: 390, height: 844 } });

test.describe('due time clock header', () => {
  test('shows empty hour and minute before a time, switches between the hour and minute faces, shows the chosen hour when reopened, keeps the earlier time on Close, and fits a 393 by 659 screen', async ({
    page,
  }) => {
    const dialog = dueDateDialog(page);
    const clock = dueTimeDialog(page);
    const timeField = dialog.getByLabel('Time', { exact: true });
    const openClock = dialog.getByRole('button', { name: 'Open the clock' });
    const hourFace = clock.getByRole('radiogroup', { name: 'Hour' });
    const minuteFace = clock.getByRole('radiogroup', { name: 'Minute' });
    const clockLaidOut = {
      isDialogOnScreen: true,
      isDialOnScreen: true,
      isPageInsideScreenWidth: true,
      isSetTimeBelowDial: true,
    };

    await createAccount(page, 'due-clock-header@example.com');
    await addAndOpenTask(page, 'Call the bank');
    await page.setViewportSize({ width: 393, height: 659 });
    await dueRow(page).click();
    await dialog.getByLabel('Date', { exact: true }).fill('2099-01-15');
    await openClock.click();

    await expect(clock.getByRole('button', { name: 'Choose the hour', exact: true })).toHaveText(
      '--'
    );
    await expect(
      clock.getByRole('button', { name: 'Choose the minute', exact: true })
    ).toBeDisabled();
    await expect(clock.getByRole('button', { name: 'Choose the minute', exact: true })).toHaveText(
      '--'
    );
    await expect.poll(() => readDueClockLayout(page)).toEqual(clockLaidOut);

    await hourFace.getByRole('radio', { name: '17', exact: true }).click();
    await expect(minuteFace.getByRole('radio')).toHaveCount(12);
    await expect(minuteFace.getByRole('radio').first()).toHaveAccessibleName('00');
    await expect(minuteFace.getByRole('radio').last()).toHaveAccessibleName('55');
    await expect(clock.getByRole('button', { name: 'Choose the hour, now 17' })).toBeVisible();

    await minuteFace.getByRole('radio', { name: '15', exact: true }).click();
    await expect(timeField).toHaveValue('17:15');
    await expect(minuteFace.getByRole('radio', { name: '15', exact: true })).toHaveAttribute(
      'aria-checked',
      'true'
    );

    await clock.getByRole('button', { name: 'Choose the hour, now 17' }).click();
    await expect(hourFace).toBeVisible();
    await expect(minuteFace).toHaveCount(0);
    await clock.getByRole('button', { name: 'Choose the minute, now 15' }).click();
    await expect(minuteFace).toBeVisible();
    await expect(hourFace).toHaveCount(0);
    await clock.getByRole('button', { name: 'Set time' }).click();
    await expect(clock).toBeHidden();
    await expect(timeField).toHaveValue('17:15');

    await openClock.click();
    await expect(hourFace.getByRole('radio', { name: '17', exact: true })).toHaveAttribute(
      'aria-checked',
      'true'
    );
    await hourFace.getByRole('radio', { name: '09', exact: true }).click();
    await clock.getByRole('button', { name: 'Close' }).click();

    await expect(clock).toBeHidden();
    await expect(timeField).toHaveValue('17:15');
  });
});

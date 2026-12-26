import {
  calendarCard,
  calendarTest,
  openSettingsAsNewUser,
  readAheadDialog,
  readCalendarCardLayout,
  readReadAheadDialogLayout,
  saveDaysAhead,
} from './_fixtures/calendar';
import { HOUR, readEvents, timed, toIds } from './_fixtures/calendar-events';
import { expect } from './_fixtures/test-with-server';

const DAY = 24 * HOUR;
const CARD_FITS = {
  isPageInsideScreenWidth: true,
  isHeadingOnScreen: true,
  isEachPartInsideCard: true,
  arePartsStacked: true,
  arePartsApart: true,
  isEachButtonOnOneLine: true,
};
const DIALOG_FITS = {
  isDialogOnScreen: true,
  isEachPartInsideDialog: true,
  arePartsApart: true,
  isUnitBesideField: true,
};

calendarTest.use({ viewport: { width: 393, height: 659 } });

calendarTest.describe('Read ahead setting with a fake Google service', () => {
  calendarTest(
    'reads as far ahead as the saved number, and keeps the number after disconnecting',
    async ({ page, google }) => {
      google.calendarList.calendars = [{ id: 'blocks-id', summary: 'Blocks', primary: true }];
      google.calendarEvents.calendars = [
        {
          calendarId: 'blocks-id',
          events: [
            timed({ id: 'soon', summary: 'Morning', startHours: 3, endHours: 4 }),
            timed({ id: 'in-20-days', summary: 'Workout', startHours: 480, endHours: 481 }),
          ],
        },
      ];
      await openSettingsAsNewUser(page, {
        name: 'Ada',
        email: 'calendar-read-ahead@example.com',
        password: 'a-long-test-password',
      });
      const card = calendarCard(page);
      const dialog = readAheadDialog(page);
      await expect(card.getByRole('button', { name: 'Connect Google Calendar' })).toBeVisible();
      await expect(card.getByRole('button', { name: /^Read ahead/ })).toHaveCount(0);

      await card.getByRole('button', { name: 'Connect Google Calendar' }).click();
      await card.getByRole('button', { name: 'Blocks calendar, Choose a calendar' }).click();
      await page.getByRole('radio', { name: 'Blocks' }).click();
      await expect(card).toContainText(/Last read at/);
      expect(toIds(await readEvents(page))).toEqual(['soon']);

      await card.getByRole('button', { name: 'Read ahead, 2 days' }).click();
      await page.route('**/rpc/calendar/saveReadAhead', route => route.abort());
      await saveDaysAhead(page, '30');
      await expect(dialog).toContainText('The number of days was not saved. Try again.');
      await expect(dialog.getByLabel('Number of days')).toHaveValue('30');

      await page.unroute('**/rpc/calendar/saveReadAhead');
      const requestsBeforeSaving = google.calendarEvents.requests.length;
      await dialog.getByRole('button', { name: 'Save' }).click();
      await expect(dialog).toBeHidden();
      await expect(card.getByRole('button', { name: 'Read ahead, 30 days' })).toBeVisible();
      expect(google.calendarEvents.requests).toHaveLength(requestsBeforeSaving);

      await page.reload();
      await expect(card.getByRole('button', { name: 'Read ahead, 30 days' })).toBeVisible();
      expect(toIds(await readEvents(page)).sort()).toEqual(['in-20-days', 'soon']);
      const windowEnd = Date.parse(google.calendarEvents.requests.at(-1)?.timeMax ?? '');
      expect(windowEnd - Date.now()).toBeGreaterThan(29 * DAY);
      expect(windowEnd - Date.now()).toBeLessThan(31 * DAY);

      await card.getByRole('button', { name: 'Disconnect Google Calendar' }).click();
      await expect(card).toContainText('Google Calendar is not connected.');
      await expect(card.getByRole('button', { name: /^Read ahead/ })).toHaveCount(0);

      await card.getByRole('button', { name: 'Connect Google Calendar' }).click();
      await expect(card.getByRole('button', { name: 'Read ahead, 30 days' })).toBeVisible();
    }
  );

  calendarTest(
    'fits the row and the dialog on a phone, and works with the keyboard alone',
    async ({ page, google }) => {
      const longName = 'Morning workouts, errands, and deep work blocks for the whole family plan';
      google.calendarList.calendars = [{ id: 'long-id', summary: longName, primary: true }];
      await openSettingsAsNewUser(page, {
        name: 'Ada',
        email: 'calendar-read-ahead-fit@example.com',
        password: 'a-long-test-password',
      });
      const card = calendarCard(page);
      const dialog = readAheadDialog(page);
      await card.getByRole('button', { name: 'Connect Google Calendar' }).click();
      await card.getByRole('button', { name: 'Blocks calendar, Choose a calendar' }).click();
      await page.getByRole('radio', { name: longName }).click();
      const row = card.getByRole('button', { name: 'Read ahead, 2 days' });
      await expect(row).toBeEnabled();
      await expect.poll(() => readCalendarCardLayout(page)).toEqual(CARD_FITS);

      await row.focus();
      await page.keyboard.press('Enter');
      const field = dialog.getByLabel('Number of days');
      await expect(field).toBeFocused();
      await expect(field).toHaveValue('2');
      expect(await readReadAheadDialogLayout(page)).toEqual(DIALOG_FITS);

      await field.fill('91');
      await page.keyboard.press('Enter');
      await expect(dialog).toContainText('Use a number from 2 to 90.');
      expect(await readReadAheadDialogLayout(page)).toEqual(DIALOG_FITS);

      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(row).toBeFocused();

      await page.keyboard.press('Enter');
      await expect(field).toBeFocused();
      await expect(field).toHaveValue('2');
      await page.route('**/rpc/calendar/saveReadAhead', route => route.abort());
      await field.fill('90');
      await page.keyboard.press('Enter');
      await expect(dialog).toContainText('The number of days was not saved. Try again.');
      expect(await readReadAheadDialogLayout(page)).toEqual(DIALOG_FITS);

      await page.unroute('**/rpc/calendar/saveReadAhead');
      await field.press('Enter');
      await expect(card.getByRole('button', { name: 'Read ahead, 90 days' })).toBeFocused();

      google.rejectIssuedRefreshTokens();
      await page.reload();
      await expect(card).toContainText('Google no longer accepts the connection.');
      await expect(card.getByRole('button', { name: 'Read ahead, 90 days' })).toBeVisible();
      await expect.poll(() => readCalendarCardLayout(page)).toEqual(CARD_FITS);
    }
  );
});

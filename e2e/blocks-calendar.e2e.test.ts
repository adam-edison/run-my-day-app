import {
  blocksCalendarDialog,
  calendarCard,
  calendarTest,
  openSettingsAsNewUser,
} from './_fixtures/calendar';
import { expect } from './_fixtures/test-with-server';

const PHONE = { width: 393, height: 659 };

calendarTest.use({ viewport: PHONE });

calendarTest.describe('Blocks calendar choice with a fake Google service', () => {
  calendarTest(
    'chooses, keeps, replaces, and recovers the blocks calendar',
    async ({ page, browser, baseURL, google }) => {
      google.calendarList.calendars = [
        { id: 'workouts-id', summary: 'Workouts' },
        { id: 'errands-id', summary: 'Errands' },
        { id: 'ada@example.com', summary: 'ada@example.com', primary: true },
      ];
      await openSettingsAsNewUser(page, {
        name: 'Ada',
        email: 'blocks-calendar@example.com',
        password: 'a-long-test-password',
      });
      const card = calendarCard(page);
      const dialog = blocksCalendarDialog(page);
      await card.getByRole('button', { name: 'Connect Google Calendar' }).click();

      await expect(card).toContainText('Google Calendar is connected.');
      const emptyField = card.getByRole('button', { name: 'Blocks calendar, Choose a calendar' });
      await expect(emptyField).toBeVisible();

      await emptyField.click();

      await expect(dialog.getByRole('radio')).toHaveText([
        'ada@example.com',
        'Errands',
        'Workouts',
      ]);

      await dialog.getByRole('radio', { name: 'Workouts' }).click();

      await expect(card.getByRole('button', { name: 'Blocks calendar, Workouts' })).toBeVisible();
      expect(google.calendarList.calendars.map(calendar => calendar.id)).toEqual([
        'workouts-id',
        'errands-id',
        'ada@example.com',
      ]);

      await page.reload();

      await expect(card.getByRole('button', { name: 'Blocks calendar, Workouts' })).toBeVisible();

      const otherContext = await browser.newContext({ baseURL, viewport: PHONE });
      const otherPage = await otherContext.newPage();
      await openSettingsAsNewUser(otherPage, {
        name: 'Bo',
        email: 'blocks-calendar-other@example.com',
        password: 'a-long-test-password',
      });
      const otherCard = calendarCard(otherPage);
      await otherCard.getByRole('button', { name: 'Connect Google Calendar' }).click();

      await expect(
        otherCard.getByRole('button', { name: 'Blocks calendar, Choose a calendar' })
      ).toBeVisible();
      await otherContext.close();

      google.calendarList.calendars = google.calendarList.calendars.filter(
        calendar => calendar.id !== 'workouts-id'
      );
      await page.reload();

      await expect(card).toContainText(
        'Your blocks calendar "Workouts" is no longer in your Google calendars. ' +
          'Choose another blocks calendar.'
      );
      await expect(emptyField).toBeVisible();

      await emptyField.click();
      await dialog.getByRole('radio', { name: 'Errands' }).click();

      await expect(card.getByRole('button', { name: 'Blocks calendar, Errands' })).toBeVisible();
      await expect(card).not.toContainText('is no longer in your Google calendars');

      await card.getByRole('button', { name: 'Blocks calendar, Errands' }).click();
      google.calendarList.calendars = google.calendarList.calendars.filter(
        calendar => calendar.id !== 'errands-id'
      );
      await dialog.getByRole('radio', { name: 'Errands' }).click();

      await expect(card).toContainText(
        'That calendar is no longer in your Google calendars. Choose another.'
      );
      await card.getByRole('button', { name: /^Blocks calendar, / }).click();
      await expect(dialog.getByRole('radio')).toHaveText(['ada@example.com']);
      await dialog.getByRole('button', { name: 'Cancel' }).click();

      google.calendarList.fails = true;
      await page.reload();

      await expect(card).toContainText('Your Google calendars could not be loaded. Try again.');

      google.calendarList.fails = false;
      await card.getByRole('button', { name: 'Try again' }).click();

      await expect(card.getByRole('button', { name: /^Blocks calendar, / })).toBeVisible();
      await expect(card).not.toContainText('could not be loaded');

      google.rejectIssuedRefreshTokens();
      await page.reload();

      await expect(card).toContainText(
        'Google no longer accepts the connection. Connect Google Calendar again.'
      );
      await expect(card.getByRole('button', { name: 'Disconnect Google Calendar' })).toBeVisible();

      google.calendarList.calendars = [
        { id: 'ada@example.com', summary: 'ada@example.com', primary: true },
        { id: 'errands-id', summary: 'Errands' },
      ];
      await card.getByRole('button', { name: 'Connect Google Calendar', exact: true }).click();

      await expect(card.getByRole('button', { name: 'Blocks calendar, Errands' })).toBeVisible();
    }
  );
});

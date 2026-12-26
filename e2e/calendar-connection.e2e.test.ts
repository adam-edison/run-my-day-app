import {
  calendarCard,
  calendarTest,
  openSettingsAsNewUser,
  readCalendarCardLayout,
} from './_fixtures/calendar';
import { expect, test } from './_fixtures/test-with-server';

const ALL_FITS = {
  isPageInsideScreenWidth: true,
  isHeadingOnScreen: true,
  isEachPartInsideCard: true,
  arePartsStacked: true,
  arePartsApart: true,
  isEachButtonOnOneLine: true,
};

test.describe('Google Calendar settings on a server without the Google settings', () => {
  test('fits the Calendar card that names the missing settings on a phone', async ({ page }) => {
    await openSettingsAsNewUser(page, {
      name: 'Ada',
      email: 'calendar-unset@example.com',
      password: 'a-long-test-password',
    });
    const card = calendarCard(page);

    await expect(card).toContainText('CALENDAR_TOKEN_ENCRYPTION_KEY');
    expect(await readCalendarCardLayout(page)).toEqual(ALL_FITS);
  });
});

calendarTest.describe('Google Calendar connection with a fake Google service', () => {
  calendarTest(
    'connects and disconnects with the keyboard alone and with touch',
    async ({ page, browser, baseURL }) => {
      await openSettingsAsNewUser(page, {
        name: 'Ada',
        email: 'calendar-keyboard@example.com',
        password: 'a-long-test-password',
      });
      const card = calendarCard(page);
      const connect = card.getByRole('button', { name: 'Connect Google Calendar' });

      await connect.focus();
      await page.keyboard.press('Enter');

      await expect(card).toContainText('Google Calendar is connected.');

      await card.getByRole('button', { name: 'Disconnect Google Calendar' }).focus();
      await page.keyboard.press('Enter');

      await expect(card).toContainText('Google Calendar is not connected.');

      const touchContext = await browser.newContext({ baseURL, hasTouch: true });
      const touchPage = await touchContext.newPage();
      await openSettingsAsNewUser(touchPage, {
        name: 'Bo',
        email: 'calendar-touch@example.com',
        password: 'a-long-test-password',
      });
      const touchCard = calendarCard(touchPage);
      await touchCard.getByRole('button', { name: 'Connect Google Calendar' }).tap();

      await expect(touchCard).toContainText('Google Calendar is connected.');

      await touchCard.getByRole('button', { name: 'Disconnect Google Calendar' }).tap();

      await expect(touchCard).toContainText('Google Calendar is not connected.');
      await touchContext.close();
    }
  );
});

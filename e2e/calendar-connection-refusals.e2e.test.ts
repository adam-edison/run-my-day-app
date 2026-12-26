import {
  calendarCard,
  calendarTest,
  openSettingsAsNewUser,
  readCalendarCardLayout,
  readCallbackAddress,
} from './_fixtures/calendar';
import { expect } from './_fixtures/test-with-server';

const ALL_FITS = {
  isPageInsideScreenWidth: true,
  isHeadingOnScreen: true,
  isEachPartInsideCard: true,
  arePartsStacked: true,
  arePartsApart: true,
  isEachButtonOnOneLine: true,
};

calendarTest.describe('Google Calendar connections that do not finish', () => {
  calendarTest(
    'explains a refused permission, a missing permission, and a failed token exchange',
    async ({ page, google }) => {
      await openSettingsAsNewUser(page, {
        name: 'Ada',
        email: 'calendar-refusals@example.com',
        password: 'a-long-test-password',
      });
      const card = calendarCard(page);
      const connect = card.getByRole('button', { name: 'Connect Google Calendar' });

      google.consentAnswer = 'deny';
      await connect.click();

      await expect(card.getByRole('alert')).toHaveText(
        'Google Calendar was not connected, because you did not allow access.'
      );

      google.consentAnswer = 'calendarListOnly';
      await connect.click();

      await expect(card.getByRole('alert')).toHaveText(
        'Google Calendar was not connected, because a permission was not allowed. ' +
          'Connect again and allow Run My Day to see your calendars and their events.'
      );
      expect(google.revokedTokens).toEqual(google.issuedRefreshTokens);
      expect(await readCalendarCardLayout(page)).toEqual(ALL_FITS);

      google.consentAnswer = 'allow';
      google.failsTokenExchange = true;
      await connect.click();

      await expect(card.getByRole('alert')).toHaveText(
        'Google did not finish the connection. Try again.'
      );
      await expect(card).toContainText('Google Calendar is not connected.');
    }
  );

  calendarTest(
    "refuses a changed state value and another user's connection attempt",
    async ({ page, browser, baseURL, google }) => {
      await openSettingsAsNewUser(page, {
        name: 'Ada',
        email: 'calendar-state@example.com',
        password: 'a-long-test-password',
      });
      const card = calendarCard(page);
      const expiredMessage =
        'The connection took too long or was started from another account. ' +
        'Connect Google Calendar again.';

      await page.goto('/api/calendar/google/callback?code=made-up&state=v1.changed');

      await expect(card.getByRole('alert')).toHaveText(expiredMessage);
      await expect(page).toHaveURL(/\/settings$/);

      const callbackAddress = await readCallbackAddress(page, google);
      const otherContext = await browser.newContext({ baseURL });
      const otherPage = await otherContext.newPage();
      await openSettingsAsNewUser(otherPage, {
        name: 'Bo',
        email: 'calendar-state-other@example.com',
        password: 'a-long-test-password',
      });
      await otherPage.goto(callbackAddress);

      await expect(calendarCard(otherPage).getByRole('alert')).toHaveText(expiredMessage);
      await expect(calendarCard(otherPage)).toContainText('Google Calendar is not connected.');
      await otherContext.close();
      await page.goto('/settings');
      await expect(card).toContainText('Google Calendar is not connected.');
    }
  );
});

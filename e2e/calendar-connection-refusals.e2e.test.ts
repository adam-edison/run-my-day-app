import { endAccountSessions, fillSignIn } from './_fixtures/account';
import {
  calendarCard,
  calendarTest,
  openSettingsAsNewUser,
  readCalendarCardLayout,
  readCallbackAddress,
} from './_fixtures/calendar';
import { expect, test } from './_fixtures/test-with-server';

const PHONE = { width: 393, height: 659 };
const DESKTOP = { width: 1280, height: 800 };
const ALL_FITS = {
  isPageInsideScreenWidth: true,
  isHeadingOnScreen: true,
  isEachPartInsideCard: true,
  arePartsStacked: true,
  arePartsApart: true,
  isEachButtonOnOneLine: true,
};

test.use({ viewport: PHONE });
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
      await page.setViewportSize(DESKTOP);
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
      const otherContext = await browser.newContext({ baseURL, viewport: PHONE });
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

  calendarTest(
    'disconnects when Google refuses the revoke, and keeps the connection when the server refuses',
    async ({ page, google }) => {
      await openSettingsAsNewUser(page, {
        name: 'Ada',
        email: 'calendar-disconnect@example.com',
        password: 'a-long-test-password',
      });
      const card = calendarCard(page);
      const connect = card.getByRole('button', { name: 'Connect Google Calendar' });
      const disconnect = card.getByRole('button', { name: 'Disconnect Google Calendar' });
      await connect.click();
      await expect(card).toContainText('Google Calendar is connected.');

      await page.route('**/rpc/calendar/disconnect', route => route.fulfill({ status: 500 }));
      await disconnect.click();

      await expect(card.getByRole('alert')).toHaveText(
        'Google Calendar could not be disconnected. Try again.'
      );
      await expect(card).toContainText('Google Calendar is connected.');

      await page.unroute('**/rpc/calendar/disconnect');
      google.failsRevoke = true;
      await disconnect.click();

      await expect(card).toContainText('Google Calendar is not connected.');
      await page.reload();
      await expect(card).toContainText('Google Calendar is not connected.');
    }
  );

  calendarTest(
    'replaces the connection from an old tab, and revokes nothing at Google',
    async ({ page, context, google }) => {
      await openSettingsAsNewUser(page, {
        name: 'Ada',
        email: 'calendar-old-tab@example.com',
        password: 'a-long-test-password',
      });
      const oldTab = await context.newPage();
      await oldTab.goto('/settings');
      await expect(calendarCard(oldTab)).toContainText('Google Calendar is not connected.');

      await calendarCard(page).getByRole('button', { name: 'Connect Google Calendar' }).click();
      await expect(calendarCard(page)).toContainText('Google Calendar is connected.');
      await calendarCard(oldTab).getByRole('button', { name: 'Connect Google Calendar' }).click();

      await expect(calendarCard(oldTab)).toContainText('Google Calendar is connected.');
      expect(google.revokedTokens).toEqual([]);
    }
  );

  calendarTest(
    'sends the user to sign in, and stores nothing, when the session ends before Google answers',
    async ({ page, baseURL, google }) => {
      const account = {
        name: 'Ada',
        email: 'calendar-session@example.com',
        password: 'a-long-test-password',
      };
      await openSettingsAsNewUser(page, account);
      await page.route(`${google.address}/o/oauth2/v2/auth**`, async route => {
        await endAccountSessions(baseURL ?? '', account);
        await route.continue();
      });

      await calendarCard(page).getByRole('button', { name: 'Connect Google Calendar' }).click();

      await expect(page.getByRole('form', { name: 'Sign in' })).toBeVisible();

      await page.unrouteAll();
      await fillSignIn(page, account);
      await page.getByRole('button', { name: 'Sign in' }).click();
      await expect(page.getByRole('form', { name: 'Sign in' })).toBeHidden();
      await page.goto('/settings');

      await expect(calendarCard(page)).toContainText('Google Calendar is not connected.');
    }
  );
});

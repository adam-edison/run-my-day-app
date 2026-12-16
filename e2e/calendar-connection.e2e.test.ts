import {
  CALENDAR_LIST_SCOPE,
  EVENTS_SCOPE,
  FAKE_GOOGLE_CLIENT_ID,
} from '../apps/server/tests/_fakes/google/google-service.fake';
import {
  calendarCard,
  calendarTest,
  openSettingsAsNewUser,
  readCalendarCardLayout,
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
test.describe('Google Calendar settings on a server without the Google settings', () => {
  test('names all three missing settings, offers no connect button, and fits both screens', async ({
    page,
  }) => {
    await openSettingsAsNewUser(page, {
      name: 'Ada',
      email: 'calendar-unset@example.com',
      password: 'a-long-test-password',
    });
    const card = calendarCard(page);

    await expect(card).toContainText(
      'Google Calendar needs these server settings: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, ' +
        'and CALENDAR_TOKEN_ENCRYPTION_KEY.'
    );
    await expect(card.getByRole('button')).toHaveCount(0);
    expect(await readCalendarCardLayout(page)).toEqual(ALL_FITS);

    await page.setViewportSize(DESKTOP);

    expect(await readCalendarCardLayout(page)).toEqual(ALL_FITS);
  });
});

test.describe('Google Calendar settings on a server with only the client ID', () => {
  test.use({ serverEnv: { GOOGLE_CLIENT_ID: FAKE_GOOGLE_CLIENT_ID } });

  test('names only the two missing settings', async ({ page }) => {
    await openSettingsAsNewUser(page, {
      name: 'Ada',
      email: 'calendar-client-id@example.com',
      password: 'a-long-test-password',
    });

    await expect(calendarCard(page)).toContainText(
      'Google Calendar needs these server settings: GOOGLE_CLIENT_SECRET and ' +
        'CALENDAR_TOKEN_ENCRYPTION_KEY.'
    );
  });
});
calendarTest.describe('Google Calendar connection with a fake Google service', () => {
  calendarTest(
    'connects read-only, stays apart from another user, and disconnects',
    async ({ page, browser, baseURL, google }) => {
      await openSettingsAsNewUser(page, {
        name: 'Ada',
        email: 'calendar-connect@example.com',
        password: 'a-long-test-password',
      });
      const card = calendarCard(page);
      await expect(card).toContainText('Google Calendar is not connected.');
      expect(await readCalendarCardLayout(page)).toEqual(ALL_FITS);

      await card.getByRole('button', { name: 'Connect Google Calendar' }).click();

      await expect(card).toContainText('Google Calendar is connected.');
      await expect(page).toHaveURL(/\/settings$/);
      const [request] = google.authorizationRequests;
      expect({
        scope: request?.get('scope'),
        accessType: request?.get('access_type'),
        hasState: (request?.get('state') ?? '') !== '',
        challengeMethod: request?.get('code_challenge_method'),
      }).toEqual({
        scope: `${EVENTS_SCOPE} ${CALENDAR_LIST_SCOPE}`,
        accessType: 'offline',
        hasState: true,
        challengeMethod: 'S256',
      });

      await page.reload();

      await expect(card).toContainText('Google Calendar is connected.');

      const otherContext = await browser.newContext({ baseURL, viewport: PHONE });
      const otherPage = await otherContext.newPage();
      await openSettingsAsNewUser(otherPage, {
        name: 'Bo',
        email: 'calendar-other@example.com',
        password: 'a-long-test-password',
      });
      await expect(calendarCard(otherPage)).toContainText('Google Calendar is not connected.');
      await otherContext.close();

      await card.getByRole('button', { name: 'Disconnect Google Calendar' }).click();

      await expect(card).toContainText('Google Calendar is not connected.');
      await expect(card.getByRole('button', { name: 'Connect Google Calendar' })).toBeVisible();
      expect(google.revokedTokens).toEqual(google.issuedRefreshTokens);
    }
  );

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

      const touchContext = await browser.newContext({ baseURL, viewport: PHONE, hasTouch: true });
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

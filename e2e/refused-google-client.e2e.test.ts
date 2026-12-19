import {
  calendarCard,
  calendarTest,
  openSettingsAsNewUser,
  readCalendarCardLayout,
} from './_fixtures/calendar';
import { expect } from './_fixtures/test-with-server';

const PHONE = { width: 393, height: 659 };
const DESKTOP = { width: 1280, height: 800 };
const CARD_FITS = {
  isPageInsideScreenWidth: true,
  isHeadingOnScreen: true,
  isEachPartInsideCard: true,
  arePartsStacked: true,
  arePartsApart: true,
  isEachButtonOnOneLine: true,
};

calendarTest.use({ viewport: PHONE });

calendarTest.describe('A Google client that Google refuses', () => {
  calendarTest(
    'names the server settings to check, fits both screens, and still disconnects',
    async ({ page, google }) => {
      await openSettingsAsNewUser(page, {
        name: 'Ada',
        email: 'refused-client@example.com',
        password: 'a-long-test-password',
      });
      const card = calendarCard(page);
      await card.getByRole('button', { name: 'Connect Google Calendar' }).click();
      await expect(card.getByRole('button', { name: /^Blocks calendar, / })).toBeVisible();

      google.refusedClientError = 'invalid_client';
      await page.reload();

      await expect(card).toContainText(
        "Google does not accept this server's Google client ID or secret. " +
          'Check GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in the server settings.'
      );
      await expect(card.getByRole('button', { name: 'Try again' })).toHaveCount(0);
      await expect(card.getByRole('button', { name: /^Blocks calendar, / })).toHaveCount(0);

      for (const viewport of [PHONE, DESKTOP]) {
        await page.setViewportSize(viewport);
        await expect.poll(() => readCalendarCardLayout(page)).toEqual(CARD_FITS);
      }

      await card.getByRole('button', { name: 'Disconnect Google Calendar' }).click();

      await expect(card).toContainText('Google Calendar is not connected.');
    }
  );

  calendarTest(
    'names the server settings to check after Google refuses the client during connecting',
    async ({ page, google }) => {
      await openSettingsAsNewUser(page, {
        name: 'Ada',
        email: 'refused-client-connect@example.com',
        password: 'a-long-test-password',
      });
      const card = calendarCard(page);
      google.refusedClientError = 'invalid_client';

      await card.getByRole('button', { name: 'Connect Google Calendar' }).click();

      await expect(card).toContainText(
        "Google Calendar was not connected, because Google does not accept this server's " +
          'Google client ID or secret. Check GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in ' +
          'the server settings.'
      );
      await expect(card).toContainText('Google Calendar is not connected.');
      await expect(page).toHaveURL(/\/settings$/);

      for (const viewport of [PHONE, DESKTOP]) {
        await page.setViewportSize(viewport);
        await expect.poll(() => readCalendarCardLayout(page)).toEqual(CARD_FITS);
      }
    }
  );
});

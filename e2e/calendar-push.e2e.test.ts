import { chooseFromAccountMenu, fillSignIn } from './_fixtures/account';
import {
  blocksCalendarDialog,
  calendarCard,
  openSettingsAsNewUser,
  readCalendarCardLayout,
} from './_fixtures/calendar';
import { timed } from './_fixtures/calendar-events';
import {
  calendarPushTest,
  findChannel,
  readLastReadAt,
  sendChangeReport,
} from './_fixtures/calendar-push';
import { savePullRequestScreenshot } from './_fixtures/screenshots';
import { expect } from './_fixtures/test-with-server';

const LONG_NAME = 'Every block of the week for work, home, workouts, and the errands in between';
const CARD_FITS = {
  isPageInsideScreenWidth: true,
  isHeadingOnScreen: true,
  isEachPartInsideCard: true,
  arePartsStacked: true,
  arePartsApart: true,
  isEachButtonOnOneLine: true,
};

calendarPushTest.describe('Google push notifications with a fake Google service', () => {
  calendarPushTest(
    'reads the calendar after a report, and follows the choice, a sign-out, and a disconnect',
    async ({ page, google }, testInfo) => {
      const { requests } = google.calendarEvents;
      const { startedChannels, stoppedChannelIds } = google.calendarWatch;
      const account = {
        name: 'Ada',
        email: 'calendar-push@example.com',
        password: 'a-long-test-password',
      };
      google.calendarList.calendars = [
        { id: 'blocks-id', summary: 'Blocks', primary: true },
        { id: 'other-id', summary: LONG_NAME },
      ];
      google.calendarEvents.calendars = [{ calendarId: 'blocks-id', events: [] }];

      await openSettingsAsNewUser(page, account);
      const card = calendarCard(page);
      const dialog = blocksCalendarDialog(page);
      await card.getByRole('button', { name: 'Connect Google Calendar' }).click();
      await expect(card).toContainText('Google Calendar is connected.');
      expect(startedChannels).toEqual([]);

      await card.getByRole('button', { name: 'Blocks calendar, Choose a calendar' }).click();
      await dialog.getByRole('radio', { name: 'Blocks' }).click();

      await expect(card).toContainText(/Last read at \d{1,2}:\d{2}/);
      expect(startedChannels).toMatchObject([
        {
          calendarId: 'blocks-id',
          address: 'https://push.example.com:8443/api/calendar/google/notifications',
        },
      ]);
      await savePullRequestScreenshot(page, testInfo, '1-blocks-calendar-chosen');

      const blocksChannel = findChannel(google, 'blocks-id');
      const firstReadAt = await readLastReadAt(page);
      const requestsBefore = requests.length;
      google.calendarEvents.calendars[0]?.events.push(
        timed({ id: 'evening', summary: 'Evening', startHours: 20, endHours: 21 })
      );

      const sync = await sendChangeReport(page, { ...blocksChannel, state: 'sync' });
      const wrongToken = await sendChangeReport(page, {
        channelId: blocksChannel.channelId,
        channelToken: 'v1.wrong.wrong.wrong',
      });
      const missingToken = await sendChangeReport(page, { channelId: blocksChannel.channelId });

      expect([sync.status(), wrongToken.status(), missingToken.status()]).toEqual([204, 403, 403]);
      expect(requests).toHaveLength(requestsBefore);

      const report = await sendChangeReport(page, blocksChannel);

      expect(report.status()).toBe(204);
      await expect.poll(() => readLastReadAt(page)).not.toBe(firstReadAt);
      expect(requests).toHaveLength(requestsBefore + 1);
      const reportReadAt = await readLastReadAt(page);

      const settingsStatus = page.waitForResponse('**/rpc/calendar/status');
      await page.getByRole('tab', { name: 'Plan' }).click();
      await expect(card).toBeHidden();
      await chooseFromAccountMenu(page, 'Settings');
      const shownStatus = (await (await settingsStatus).json()) as { json: { lastReadAt: string } };

      expect(shownStatus.json.lastReadAt).toBe(reportReadAt);
      await expect(card).toContainText(/Last read at \d{1,2}:\d{2}/);
      expect(requests).toHaveLength(requestsBefore + 1);
      expect(await readCalendarCardLayout(page)).toEqual(CARD_FITS);
      await savePullRequestScreenshot(page, testInfo, '2-read-after-a-report');

      google.calendarEvents.fails = true;
      const failedReport = await sendChangeReport(page, blocksChannel);

      expect(failedReport.status()).toBe(204);
      await expect.poll(() => requests.length).toBe(requestsBefore + 2);
      expect(await readLastReadAt(page)).toBe(reportReadAt);

      google.calendarEvents.fails = false;
      await card.getByRole('button', { name: 'Blocks calendar, Blocks' }).click();
      await dialog.getByRole('radio', { name: LONG_NAME }).click();

      await expect(
        card.getByRole('button', { name: `Blocks calendar, ${LONG_NAME}` })
      ).toBeVisible();
      await expect.poll(() => stoppedChannelIds).toEqual([blocksChannel.channelId]);
      expect(startedChannels.map(({ calendarId }) => calendarId)).toEqual([
        'blocks-id',
        'other-id',
      ]);
      expect(await readCalendarCardLayout(page)).toEqual(CARD_FITS);

      const otherChannel = findChannel(google, 'other-id');
      await page.getByRole('tab', { name: 'Plan' }).click();
      await chooseFromAccountMenu(page, 'Sign out');
      await expect(page.getByRole('form', { name: 'Sign in' })).toBeVisible();
      const requestsAtSignOut = requests.length;
      const signedOutReport = await sendChangeReport(page, otherChannel);
      await page.request.get('/api/health');

      expect(signedOutReport.status()).toBe(204);
      expect(requests).toHaveLength(requestsAtSignOut);

      await fillSignIn(page, account);
      await page.getByRole('button', { name: 'Sign in', exact: true }).click();
      await chooseFromAccountMenu(page, 'Settings');
      await card.getByRole('button', { name: 'Disconnect Google Calendar' }).click();

      await expect(card.getByRole('button', { name: 'Connect Google Calendar' })).toBeVisible();
      await expect(card).not.toContainText(/Last read/);
      expect(stoppedChannelIds).toEqual([blocksChannel.channelId, otherChannel.channelId]);
      expect(google.revokedTokens).toEqual(google.issuedRefreshTokens);
      await savePullRequestScreenshot(page, testInfo, '3-disconnected');

      const requestsAtDisconnect = requests.length;
      await sendChangeReport(page, otherChannel);
      await page.request.get('/api/health');

      expect(requests).toHaveLength(requestsAtDisconnect);
    }
  );
});

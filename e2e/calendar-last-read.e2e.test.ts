import { calendarCard, calendarTest, openSettingsAsNewUser } from './_fixtures/calendar';
import {
  type CalendarReadBody,
  dateAfterHours,
  HOUR,
  readEvents,
  timed,
  toIds,
} from './_fixtures/calendar-events';
import { expect } from './_fixtures/test-with-server';

const PHONE = { width: 393, height: 659 };

calendarTest.use({ viewport: PHONE });

calendarTest.describe('Calendar last read with a fake Google service', () => {
  calendarTest(
    'reads events, refreshes on reload, keeps events on failure, and clears on disconnect',
    async ({ page, google }) => {
      const today = dateAfterHours(24);
      const dayAfter = dateAfterHours(48);
      google.calendarList.calendars = [
        { id: 'blocks-id', summary: 'Blocks', primary: true },
        { id: 'other-id', summary: 'Other' },
      ];
      google.calendarEvents.calendars = [
        {
          calendarId: 'blocks-id',
          events: [
            timed({ id: 'morning', summary: 'Morning', startHours: 12, endHours: 13 }),
            timed({ id: 'workout-soon', summary: 'Workout', startHours: 3, endHours: 4 }),
            timed({ id: 'workout-later', summary: 'Workout', startHours: 27, endHours: 28 }),
            { id: 'holiday', summary: 'Holiday', start: { date: today }, end: { date: dayAfter } },
            timed({ id: 'too-old', summary: 'Too old', startHours: -50, endHours: -49 }),
          ],
        },
        {
          calendarId: 'other-id',
          events: [timed({ id: 'other-1', summary: 'Other event', startHours: 5, endHours: 6 })],
        },
      ];

      await openSettingsAsNewUser(page, {
        name: 'Ada',
        email: 'calendar-last-read@example.com',
        password: 'a-long-test-password',
      });
      const card = calendarCard(page);
      await card.getByRole('button', { name: 'Connect Google Calendar' }).click();
      await card.getByRole('button', { name: 'Blocks calendar, Choose a calendar' }).click();
      await page
        .getByRole('dialog', { name: 'Blocks calendar' })
        .getByRole('radio', { name: 'Blocks' })
        .click();

      await expect(card).toContainText(/Last read at \d{1,2}:\d{2}/);
      const [firstRequest] = google.calendarEvents.requests.filter(
        request => request.calendarId === 'blocks-id'
      );
      expect(firstRequest).toMatchObject({ singleEvents: 'true' });
      const windowStart = Date.parse(firstRequest?.timeMin ?? '');
      const windowEnd = Date.parse(firstRequest?.timeMax ?? '');
      expect(Date.now() - windowStart).toBeGreaterThanOrEqual(48 * HOUR);
      expect(Date.now() - windowStart).toBeLessThan(48 * HOUR + 120_000);
      expect(windowEnd - Date.now()).toBeGreaterThan(47 * HOUR);

      const first = await readEvents(page);
      expect(toIds(first).sort()).toEqual(['holiday', 'morning', 'workout-later', 'workout-soon']);
      expect(first.events.find(event => event.googleEventId === 'holiday')?.kind).toBe('allDay');

      google.calendarEvents.calendars[0]?.events.push(
        timed({ id: 'evening', summary: 'Evening', startHours: 20, endHours: 21 })
      );
      const openingRead = page.waitForResponse('**/rpc/calendar/readEvents');
      await page.reload();
      const openingResponse = await openingRead;
      const openingAnswer = (await openingResponse.json()) as { json: CalendarReadBody };
      expect(toIds(openingAnswer.json)).toContain('evening');

      const remaining = google.calendarEvents.calendars[0]?.events ?? [];
      google.calendarEvents.calendars[0] = {
        calendarId: 'blocks-id',
        events: remaining.filter(event => event.id !== 'morning'),
      };
      await page.reload();
      const afterCancel = await readEvents(page);
      expect(toIds(afterCancel)).not.toContain('morning');

      google.calendarEvents.fails = true;
      await page.reload();
      const afterFailure = await readEvents(page);
      expect(toIds(afterFailure)).toEqual(toIds(afterCancel));
      expect(afterFailure.lastReadAt).toBe(afterCancel.lastReadAt);

      google.calendarEvents.fails = false;
      google.rejectIssuedRefreshTokens();
      await page.reload();
      const afterRejected = await readEvents(page);
      expect(toIds(afterRejected)).toEqual(toIds(afterCancel));
      expect(afterRejected.lastReadAt).toBe(afterCancel.lastReadAt);
      await expect(card).toContainText('Google no longer accepts the connection.');

      await card.getByRole('button', { name: 'Connect Google Calendar', exact: true }).click();
      await card.getByRole('button', { name: 'Blocks calendar, Blocks' }).click();
      await page
        .getByRole('dialog', { name: 'Blocks calendar' })
        .getByRole('radio', { name: 'Other' })
        .click();
      await expect(card.getByRole('button', { name: 'Blocks calendar, Other' })).toBeVisible();
      await expect.poll(async () => toIds(await readEvents(page))).toEqual(['other-1']);

      await card.getByRole('button', { name: 'Disconnect Google Calendar' }).click();
      await expect(card).not.toContainText(/Last read/);
      const afterDisconnect = await readEvents(page);
      expect(afterDisconnect.events).toEqual([]);
      expect(afterDisconnect.lastReadAt).toBeNull();
    }
  );
});

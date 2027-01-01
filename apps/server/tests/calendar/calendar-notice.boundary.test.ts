import { describe, expect, it } from 'vitest';

import {
  chooseBlocksCalendars,
  connectCalendar,
  createCalendarContainer,
  PUSH_SETTINGS,
  signUpCalendarUser,
  startGoogleServiceFake,
} from '../_fixtures/calendar/calendar-app';

describe('the notice of a changed calendar with PostgreSQL and a fake Google service', () => {
  it('tells the open devices of this user that the calendar changed', async () => {
    const google = await startGoogleServiceFake();
    const container = createCalendarContainer(google, { googleSettings: PUSH_SETTINGS });
    const app = container.cradle.appRouter.createApp();
    const alice = await signUpCalendarUser(app, '198.51.100.61');
    const bob = await signUpCalendarUser(app, '198.51.100.62');
    google.calendarList.calendars = [{ id: 'blocks-id', summary: 'Blocks', primary: true }];
    await connectCalendar(alice.agent);
    await chooseBlocksCalendars(alice.agent, ['blocks-id']);
    const { changeNoticeClient, calendarNotificationService } = container.cradle;
    const phone = changeNoticeClient.watch({ userId: alice.userId, clientId: 'phone' });
    const stranger = changeNoticeClient.watch({ userId: bob.userId, clientId: 'tablet' });
    await Promise.all([phone.next(), stranger.next()]);

    await calendarNotificationService.readChangedCalendar(alice.userId);
    changeNoticeClient.publish({ userId: bob.userId, area: 'comments', clientId: '' });

    expect((await phone.next()).value).toEqual({ type: 'changed', area: 'calendar' });
    expect((await stranger.next()).value).toEqual({ type: 'changed', area: 'comments' });
    await Promise.all([phone.return?.(), stranger.return?.()]);
  });
});

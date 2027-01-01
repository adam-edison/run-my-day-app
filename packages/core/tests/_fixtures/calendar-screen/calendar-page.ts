import { createActor, waitFor } from 'xstate';

import type { CalendarStatus } from '../../../src/calendar/calendar';
import {
  type CalendarApiInterface,
  createCalendarScreenMachine,
} from '../../../src/calendar-screen/calendar-screen';

export async function openCalendarPage(
  status: CalendarStatus,
  chooseBlocksCalendars: CalendarApiInterface['chooseBlocksCalendars'],
  findCalendarStatus: CalendarApiInterface['findCalendarStatus'] = () => Promise.resolve(status)
) {
  const calendarApi: CalendarApiInterface = {
    chooseBlocksCalendars,
    findCalendarStatus,
    startCalendarConnection: () => Promise.reject(new Error('Not used')),
    disconnectCalendar: () => Promise.reject(new Error('Not used')),
    saveReadAhead: () => Promise.reject(new Error('Not used')),
    readEvents: () => Promise.reject(new Error('Not used')),
    readDay: () => Promise.reject(new Error('Not used')),
  };
  const effects = { openAuthorizationPage: () => undefined };
  const actor = createActor(createCalendarScreenMachine(calendarApi, effects, null));
  actor.start();
  await waitFor(actor, snapshot => snapshot.matches('ready'));
  return actor;
}

export function toStatus(chosenIds: string[]): CalendarStatus {
  const calendars = [
    { id: 'family', name: 'Family' },
    { id: 'workouts', name: 'Workouts' },
    { id: 'work', name: 'Work' },
  ];
  const blocksCalendars = calendars
    .filter(calendar => chosenIds.includes(calendar.id))
    .map(calendar => ({ ...calendar, lastReadAt: null }));
  return { state: 'connected', daysAhead: 2, calendars, blocksCalendars };
}

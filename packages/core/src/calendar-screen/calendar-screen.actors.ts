import { fromPromise } from 'xstate';

import type {
  CalendarConnectionStart,
  CalendarStatus,
  ReadAhead,
} from '../calendar/calendar.domain';
import type { CalendarApiInterface, ChooseBlocksCalendarsResult } from './calendar-screen.domain';

export function createCalendarActors(calendarApi: CalendarApiInterface) {
  return {
    loadStatus: fromPromise<CalendarStatus>(({ signal }) => calendarApi.findCalendarStatus(signal)),
    startConnection: fromPromise<CalendarConnectionStart>(({ signal }) =>
      calendarApi.startCalendarConnection(signal)
    ),
    disconnect: fromPromise<CalendarStatus>(({ signal }) => calendarApi.disconnectCalendar(signal)),
    chooseBlocksCalendars: fromPromise<ChooseBlocksCalendarsResult, string[]>(({ input, signal }) =>
      calendarApi.chooseBlocksCalendars({ calendarIds: input }, signal)
    ),
    saveReadAhead: fromPromise<ReadAhead, ReadAhead>(({ input, signal }) =>
      calendarApi.saveReadAhead(input, signal)
    ),
  };
}

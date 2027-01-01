import { oc } from '@orpc/contract';
import { z } from 'zod';

import {
  calendarConnectionStartSchema,
  calendarDayReadSchema,
  calendarDaySchema,
  calendarEventsReadSchema,
  calendarStatusSchema,
  chooseBlocksCalendarsSchema,
  readAheadSchema,
} from '../calendar/calendar.domain';

export const calendarContract = {
  status: oc
    .route({
      method: 'GET',
      path: '/settings/calendar',
      summary: 'Get whether Google Calendar is set up and connected',
    })
    .input(z.strictObject({}))
    .output(calendarStatusSchema),
  startConnection: oc
    .route({
      method: 'POST',
      path: '/settings/calendar/connection-attempts',
      summary: "Start a Google Calendar connection, and get the address of Google's consent page",
    })
    .input(z.strictObject({}))
    .output(calendarConnectionStartSchema),
  disconnect: oc
    .route({
      method: 'DELETE',
      path: '/settings/calendar/connection',
      summary: 'Disconnect Google Calendar, and delete the stored token',
    })
    .input(z.strictObject({}).optional())
    .output(calendarStatusSchema),
  chooseBlocksCalendars: oc
    .route({
      method: 'PUT',
      path: '/settings/calendar/blocks-calendars',
      summary: 'Choose every Google calendar whose events start blocks',
    })
    .input(chooseBlocksCalendarsSchema)
    .output(calendarStatusSchema),
  saveReadAhead: oc
    .route({
      method: 'PUT',
      path: '/settings/calendar/read-ahead',
      summary: 'Save how many days ahead the calendar is read, from the next read on',
    })
    .input(readAheadSchema)
    .output(readAheadSchema),
  readEvents: oc
    .route({
      method: 'POST',
      path: '/calendar/events/reads',
      summary: "Read the events of the signed-in user's blocks calendars",
    })
    .input(z.strictObject({}))
    .output(calendarEventsReadSchema),
  readDay: oc
    .route({
      method: 'GET',
      path: '/calendar/days/{date}',
      summary: "Read one day of the signed-in user's blocks calendars, without storing it",
    })
    .input(calendarDaySchema)
    .output(calendarDayReadSchema),
};

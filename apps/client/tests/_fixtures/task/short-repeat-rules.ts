export const steps = [
  {
    id: 's1',
    title: 'First step',
    estimateSeconds: 300,
    loopCount: 1,
    waitForDone: false,
    groupId: null,
    status: 'ready' as const,
    timeSpentSeconds: null,
    finishedRounds: 0,
    finishedLoops: 0,
  },
];
const never = { type: 'never' as const };
const weekdays = [
  'monday' as const,
  'tuesday' as const,
  'wednesday' as const,
  'thursday' as const,
  'friday' as const,
];
export const rows = [
  {
    title: 'Every 3 days',
    label: 'Repeats every 3 days',
    repeat: {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: { frequency: 'daily' as const, interval: 3, skipWeekends: false },
      ends: never,
    },
  },
  {
    title: 'Weekly on Wednesday',
    label: 'Repeats Wed',
    repeat: {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: { frequency: 'weekly' as const, interval: 1, days: ['wednesday' as const] },
      ends: { type: 'afterCount' as const, count: 3, completedCount: 0 },
    },
  },
  {
    title: 'Weekly on Monday and Thursday',
    label: 'Repeats Mon, Thu',
    repeat: {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: {
        frequency: 'weekly' as const,
        interval: 1,
        days: ['monday' as const, 'thursday' as const],
      },
      ends: never,
    },
  },
  {
    title: 'Every 2 weeks',
    label: 'Repeats every 2 wks, Mon, Thu',
    repeat: {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: {
        frequency: 'weekly' as const,
        interval: 2,
        days: ['monday' as const, 'thursday' as const],
      },
      ends: never,
    },
  },
  {
    title: 'Monthly',
    label: 'Repeats monthly, 15th',
    repeat: {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: {
        frequency: 'monthly' as const,
        interval: 1,
        on: { type: 'day' as const, day: 15 },
      },
      ends: never,
    },
  },
  {
    title: 'Yearly',
    label: 'Repeats yearly, Mar 9',
    repeat: {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: { frequency: 'yearly' as const, interval: 1, month: 3, day: 9 },
      ends: never,
    },
  },
  {
    title: 'Every weekday',
    label: 'Repeats weekdays',
    repeat: {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: {
        frequency: 'weekly' as const,
        interval: 1,
        days: weekdays,
      },
      ends: never,
    },
  },
  {
    title: 'Daily, skipping weekends',
    label: 'Repeats weekdays',
    repeat: {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: { frequency: 'daily' as const, interval: 1, skipWeekends: true },
      ends: never,
    },
  },
  {
    title: 'Every day of the week',
    label: 'Repeats daily',
    repeat: {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: {
        frequency: 'weekly' as const,
        interval: 1,
        days: [...weekdays, 'saturday' as const, 'sunday' as const],
      },
      ends: never,
    },
  },
  {
    title: 'Every 2 months',
    label: 'Repeats every 2 mos, last day',
    repeat: {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: { frequency: 'monthly' as const, interval: 2, on: { type: 'lastDay' as const } },
      ends: never,
    },
  },
  {
    title: 'Every 2 years',
    label: 'Repeats every 2 yrs, Mar 9',
    repeat: {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: { frequency: 'yearly' as const, interval: 2, month: 3, day: 9 },
      ends: never,
    },
  },
  {
    title: 'After completion',
    label: 'Repeats 3 wks after done',
    repeat: {
      type: 'completionDate' as const,
      interval: 3,
      unit: 'weeks' as const,
      ends: never,
    },
  },
  {
    title: 'Specific dates',
    label: 'Repeats on 2 dates',
    repeat: { type: 'specificDates' as const, dates: ['2026-12-21', '2026-12-30'] },
  },
  { title: 'One time', label: null, repeat: null },
];

import { toTestBlock } from '../block/test-block';
import { CalendarDay, toCalendarRead, toEntries } from '../block-run/calendar-day';
import { toTimedEvent } from '../block-run/timed-events';
import { toRoutine } from '../routine-editor/ready-routine-editor';
import { toTaskWithSteps } from './announced-run';

export function toMorningDay(times: [string, string], warningSeconds?: number): CalendarDay {
  const stretch = toTaskWithSteps('Stretch', [{ title: 'Stretch', estimateSeconds: 3600 }]);
  const pack = toTaskWithSteps('Pack', [{ title: 'Pack', estimateSeconds: 3600 }]);
  const routine = toRoutine('Morning routine', [stretch, pack]);
  const entries = toEntries([routine]);
  return new CalendarDay({
    tasks: [stretch, pack],
    routines: [routine],
    blocks: [toTestBlock('Morning', { entries, warningSeconds, announcesOverbooked: false })],
    calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', times)]),
  });
}

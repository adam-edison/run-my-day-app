import type { Block } from '../../../src/block/block';
import {
  type OneBlockDay,
  type OneBlockPage,
  type OneBlockPlace,
  toOneBlockPage,
  toPlanViewSource,
} from '../../../src/plan-view/plan-view';
import { toTestBlock } from '../block/test-block';
import { toEntries, toViewOf } from '../block-run/calendar-day';
import { timed } from '../day-timeline/utc-day';
import { type PlanDaysInput, toDatedTask, toPlanMoment } from './plan-days';

export function toErrandsExample() {
  const view = toViewOf('Errands', ['Buy stamps', 'Return the book', 'Water the plants']);
  const errands = toTestBlock('Errands', { entries: toEntries([view]) });
  const input = {
    now: '2026-03-02T08:00',
    daysAhead: 14,
    events: [
      timed('Errands', '2026-03-02T10:00', '2026-03-02T10:20'),
      timed('Errands', '2026-03-04T10:00', '2026-03-04T10:20'),
      timed('Errands', '2026-03-05T10:00', '2026-03-05T10:20'),
      timed('Errands', '2026-03-05T16:00', '2026-03-05T16:20'),
      timed('Errands', '2026-03-07T10:00', '2026-03-07T10:20'),
    ],
    blocks: [errands],
    taskViews: [view],
    tasks: [
      toDatedTask('Buy stamps', 17, '2026-03-02'),
      toDatedTask('Return the book', 15, '2026-03-02'),
      toDatedTask('Water the plants', 5, '2026-03-05'),
    ],
  };
  return { errands, input };
}

export function openBlockPlan(
  input: PlanDaysInput,
  { id }: Block,
  place: Partial<OneBlockPlace> = {}
): OneBlockPage {
  const moment = toPlanMoment(input);
  const source = toPlanViewSource(moment);
  return toOneBlockPage(source, id, { span: 'week', move: 0, chosenDay: null, ...place });
}

export function readBlockWeek({ content }: OneBlockPage): string[] {
  return content.span === 'week' ? content.days.flatMap(readBlockDay) : [];
}

export function readBlockDay({ name, dayOfMonth, emptyText, starts }: OneBlockDay): string[] {
  const day = `${name} ${dayOfMonth}`;
  return starts.length === 0
    ? [`${day} | ${emptyText}`]
    : starts.flatMap(({ time, workText, overMinutes, rows }) => [
        [day, time, workText, ...(overMinutes > 0 ? [`over by ${overMinutes}`] : [])].join(' | '),
        ...rows.map(({ title, timeText, doesFit }) =>
          [`- ${title}`, timeText, ...(doesFit ? [] : ['does not fit'])].join(', ')
        ),
      ]);
}

export function openBlockMonth(
  input: PlanDaysInput,
  block: Block,
  place: Omit<Partial<OneBlockPlace>, 'span'> = {}
) {
  const page = openBlockPlan(input, block, { ...place, span: 'month' });
  const { content } = page;

  if (content.span !== 'month') {
    throw new Error('The plan does not show a month');
  }

  const openCells = content.cells.filter(({ isDisabled }) => !isDisabled);
  return { ...content, page, openCells };
}

import type { Block } from '../../../src/block/block';
import {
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

export function readBlockPlan({ sections }: OneBlockPage): string[] {
  return sections.flatMap(({ title, time, noteText, overMinutes, rows }) => [
    [title, time, noteText, overMinutes > 0 ? `over by ${overMinutes}` : null]
      .filter(text => text !== null)
      .join(' | '),
    ...rows.map(row => `- ${row.title}, ${row.doesFit ? row.timeText : 'does not fit'}`),
  ]);
}

export function openBlockMonth(
  input: PlanDaysInput,
  block: Block,
  place: Omit<Partial<OneBlockPlace>, 'span'> = {}
) {
  const page = openBlockPlan(input, block, { ...place, span: 'month' });
  const { calendar } = page;

  if (calendar === null) {
    throw new Error('The plan does not show a month');
  }

  const openCells = calendar.cells.filter(({ isDisabled }) => !isDisabled);
  return { ...calendar, page, openCells, plan: readBlockPlan(page) };
}

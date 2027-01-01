import type { ChosenOneBlockDay, OneBlockDay, OneBlockPage } from '@run-my-day/core/plan-view';

import { pageListHeaderHeight } from '../navigation/page-list.domain';
import { planRowHeight } from '../task-view-plan/plan-items.helpers';
import { rowMinHeight } from '../theme/theme.domain';
import type { OneBlockItem } from './one-block-plan.domain';

export const startLineHeight = 44;

export const dayRowHeight = 36;

const lineHeight = 1;

const itemHeights = {
  heading: pageListHeaderHeight,
  start: rowMinHeight,
  row: planRowHeight,
  noStart: planRowHeight,
};

export function toOneBlockItems({ content }: OneBlockPage): OneBlockItem[] {
  return content.span === 'week'
    ? content.days.map(day => ({ type: 'day', key: day.date, day }))
    : toChosenDayItems(content.chosen);
}

export function toOneBlockItemHeight(item: OneBlockItem): number {
  return item.type === 'day' ? toOneBlockDayHeight(item.day) : itemHeights[item.type];
}

export function toOneBlockDayHeight({ starts }: OneBlockDay): number {
  const rowCount = starts.reduce((count, { rows }) => count + rows.length, 0);
  const lineCount = Math.max(1, starts.length);
  return lineCount * startLineHeight + rowCount * dayRowHeight + lineHeight;
}

function toChosenDayItems({ date, title, emptyText, starts }: ChosenOneBlockDay): OneBlockItem[] {
  const heading = { type: 'heading' as const, key: date, label: title };

  if (starts.length === 0) {
    return [heading, { type: 'noStart', key: `${date} none`, text: emptyText }];
  }

  const items = starts.flatMap(start => [
    { type: 'start' as const, key: start.key, start },
    ...start.rows.map(row => ({ type: 'row' as const, key: `${start.key} ${row.key}`, row })),
  ]);
  return [heading, ...items.map((item, index) => ({ ...item, isStriped: index % 2 === 1 }))];
}

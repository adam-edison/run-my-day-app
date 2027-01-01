import type { PlanViewDay, PlanViewPage, PlanViewSpan } from '@run-my-day/core/plan-view';

import { pageListHeaderHeight } from '../navigation/page-list.domain';
import { rowMinHeight } from '../theme/theme.domain';
import type { PlanViewItem } from './plan-view.domain';

export const planViewTaskHeight = 32;

export function toPlanViewItems({ days }: PlanViewPage, span: PlanViewSpan): PlanViewItem[] {
  return days.flatMap(span === 'week' ? toWeekDayItems : toDayItems);
}

export function toPlanViewItemHeight({ type }: PlanViewItem): number {
  if (type === 'day') {
    return pageListHeaderHeight;
  }

  return type === 'task' ? planViewTaskHeight : rowMinHeight;
}

function toWeekDayItems({ date, title, emptyText, blocks }: PlanViewDay): PlanViewItem[] {
  const heading = { type: 'day' as const, key: date, label: title };

  if (blocks.length === 0) {
    return [heading, { type: 'noBlocks', key: `${date} none`, text: emptyText }];
  }

  const blockItems = blocks.map((block, index) => ({
    type: 'block' as const,
    key: block.key,
    block,
    isStriped: index % 2 === 1,
  }));
  return [heading, ...blockItems];
}

function toDayItems({ blocks }: PlanViewDay): PlanViewItem[] {
  return blocks.flatMap(block => {
    const { key, isNow, rows } = block;
    const taskItems = rows.map(row => ({
      type: 'task' as const,
      key: `${key} ${row.key}`,
      row,
      isNow,
    }));
    return [{ type: 'block' as const, key, block, isStriped: false }, ...taskItems];
  });
}

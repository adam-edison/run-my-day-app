import type { PlanRow, PlanSection, TaskViewPlanPage } from '@run-my-day/core/task-view-plan';

import { pageListHeaderHeight } from '../navigation/page-list.domain';
import type { PlanItem } from './task-view-plan.domain';
import { ANY_DAY_TEXT } from './task-view-plan.messages';

export const planRowHeight = 44;

const rowWithTimesHeight = 62;

const lineHeight = 1;

const dayWithTimeHeight = 54;

export function toPlanItems({ content, anyDay }: TaskViewPlanPage): PlanItem[] {
  const anyDayItems =
    anyDay.length === 0 ? [] : toSectionItems({ title: ANY_DAY_TEXT, rows: anyDay }, 'any-day');

  if (content.span === 'week') {
    const dayItems = content.days.map(day => ({ type: 'day' as const, key: day.date, day }));
    return [...dayItems, ...anyDayItems];
  }

  return [...toSectionItems(content.chosen, 'chosen'), ...anyDayItems];
}

export function toPlanItemHeight(item: PlanItem): number {
  if (item.type === 'heading') {
    return pageListHeaderHeight;
  }

  if (item.type === 'noTasks') {
    return planRowHeight;
  }

  if (item.type === 'task') {
    return toPlanTaskHeight(item.row);
  }

  const { rows, timeText } = item.day;
  const rowsHeight = Math.max(1, rows.length) * planRowHeight;
  return Math.max(rowsHeight, timeText === null ? 0 : dayWithTimeHeight) + lineHeight;
}

export function toPlanTaskHeight({ timesText }: PlanRow): number {
  return timesText === null ? planRowHeight : rowWithTimesHeight;
}

function toSectionItems({ title, rows }: PlanSection, key: string): PlanItem[] {
  const heading = { type: 'heading' as const, key, label: title };
  const taskItems = rows.map((row, index) => toTaskItem(row, index, key));
  return taskItems.length === 0
    ? [heading, { type: 'noTasks', key: `${key}-none` }]
    : [heading, ...taskItems];
}

function toTaskItem(row: PlanRow, index: number, key: string): PlanItem {
  return { type: 'task', key: `${key}-${row.id}`, row, index };
}

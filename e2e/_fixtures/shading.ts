import type { Locator } from '@playwright/test';

import { addDays, toDayLabel } from './dates';

const shownDayCount = 42;

export function shadedDays(calendar: Locator): Locator {
  return calendar.getByRole('button', { name: /, comes due again$/ });
}

export async function readShadedLooks(calendar: Locator): Promise<string[]> {
  const looks = await shadedDays(calendar).evaluateAll(days =>
    days.map(day => {
      const text = day.querySelector('[dir="auto"]') ?? day;
      return `${getComputedStyle(day).backgroundColor} ${getComputedStyle(text).color}`;
    })
  );
  return [...new Set(looks)];
}

export async function readShadedLabels(calendar: Locator): Promise<string[]> {
  return shadedDays(calendar).evaluateAll(days =>
    days.map(day => day.getAttribute('aria-label') ?? '')
  );
}

export function everyNDays(first: Date, step: number, last: Date): Date[] {
  const dates: Date[] = [];
  for (let date = first; date <= last; date = addDays(date, step)) {
    dates.push(date);
  }
  return dates;
}

export function monthlyDates(dueDate: Date, count: number): Date[] {
  const day = dueDate.getDate();
  return Array.from(
    { length: count },
    (_, index) => new Date(dueDate.getFullYear(), dueDate.getMonth() + index + 1, day)
  ).filter(date => date.getDate() === day);
}

export function toShadedLabels(month: Date, dates: Date[]): string[] {
  const firstShown = toFirstShownDay(month);
  const lastShown = addDays(firstShown, shownDayCount - 1);
  return dates
    .filter(date => date >= firstShown && date <= lastShown)
    .map(date => `${toDayLabel(date)}, comes due again`);
}

function toFirstShownDay(month: Date): Date {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const daysSinceMonday = (first.getDay() + 6) % 7;
  return addDays(first, -daysSinceMonday);
}

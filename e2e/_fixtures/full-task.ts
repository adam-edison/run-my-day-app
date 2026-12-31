import { randomUUID } from 'node:crypto';

import { expect, type Page } from '@playwright/test';

import { isAbove } from './boxes';
import { dayFromToday, toIsoDate } from './dates';
import { dueRow, repeatRow } from './detail-rows';
import { addLongLabels } from './labels';
import { addTask } from './routine-run';
import type { CreatedTask } from './routine-run.domain';
import { changeTaskThroughApi } from './tasks';

const longTitle = `Clean ${'every corner of the whole house '.repeat(8)}`.slice(0, 200).trim();
const headers = { 'X-CSRF-Token': 'orpc' };

export function addPlainTask(page: Page): Promise<CreatedTask> {
  return addTask(page, { title: 'Pay rent', status: 'ready' });
}

export async function addFullTask(page: Page): Promise<CreatedTask> {
  const groupIds = [randomUUID(), randomUUID()] as const;
  const task = await addTask(page, {
    title: longTitle,
    status: 'ready',
    notes: Array.from({ length: 20 }, () => longTitle).join('\n\n'),
    due: {
      date: toIsoDate(dayFromToday(-400)),
      time: '23:45',
      timeZone: 'America/Port-au-Prince',
      isOptional: true,
    },
    repeat: {
      type: 'dueDates',
      ifMissed: 'oweAll',
      rule: {
        frequency: 'weekly',
        interval: 52,
        days: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'],
      },
      ends: { type: 'onDate', date: '2099-12-31' },
    },
    steps: Array.from({ length: 12 }, (_, index) => ({
      title: `${index + 1} ${longTitle}`.slice(0, 200).trim(),
      estimateSeconds: index < 8 ? 1 : 15,
      loopCount: 999,
      waitForDone: true,
      ...(index < 8 ? { groupId: groupIds[index < 4 ? 0 : 1] } : {}),
    })),
    groups: [
      {
        id: groupIds[0],
        name: `First ${longTitle}`.slice(0, 200).trim(),
        loopCount: 2,
        position: 0,
      },
      {
        id: groupIds[1],
        name: `Second ${longTitle}`.slice(0, 200).trim(),
        loopCount: 2,
        position: 4,
        parentGroupId: groupIds[0],
      },
    ],
  });
  const { categoryId, tagIds } = await addLongLabels(page);
  const tagChanges = { addedIds: tagIds, removedIds: [] };
  await changeTaskThroughApi(page, task.id, { postponeChange: 1, categoryId, tagChanges });
  for (let number = 1; number <= 20; number += 1) {
    await page.request.post(`/api/tasks/${task.id}/comments`, {
      data: { operationId: randomUUID(), text: `${number} ${longTitle}` },
      headers,
      failOnStatusCode: true,
    });
  }
  return task;
}

export async function expectTimeZoneRowInPlace(page: Page): Promise<void> {
  const timeZone = page.getByRole('button', { name: /^Time zone, .*Port-au-Prince$/ });
  expect(await isAbove(dueRow(page), timeZone)).toBe(true);
  expect(await isAbove(timeZone, repeatRow(page))).toBe(true);
}

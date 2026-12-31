import { toCurrentTask } from '@run-my-day/core/task';
import { toJoinRequests, toPickedTasks } from '@run-my-day/core/task-view-picker';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { newYorkVersion, openDeviceTaskList } from '../../_fixtures/device-data/device-task-list';
import {
  listQueries,
  manualViews,
  taskLists,
} from '../../_fixtures/device-data/task-query-arbitraries';
import { queriedLabels } from '../../_fixtures/device-data/label-arbitraries';
import { toEngineTaskList, toPickedInput } from '../../_fixtures/task/engine-task-list';

const now = '2026-12-18T15:00:00.000Z';
const routine = {
  id: '6e9d7c1f-9e4b-4b54-9f3a-1b2a5a8b0d22',
  createdAt: '2026-12-01T10:00:00.000Z',
  name: 'Morning',
  isArchived: false,
  lastRunAt: null,
};

describe('task list from SQL and from the task view engine', () => {
  it('gives the same tasks, order, counts, and joined tasks for any tasks, filter, sort, and search, also after a newer server copy', async () => {
    const queryLists = fc.array(listQueries, { minLength: 5, maxLength: 5 });
    const copies = fc.record({ tasks: taskLists, earlierTasks: fc.option(taskLists) });
    const property = fc.asyncProperty(
      copies,
      queryLists,
      manualViews,
      async ({ tasks, earlierTasks }, queries, view) => {
        const routineTasks = tasks.slice(0, 4);
        const entries = routineTasks.map(task => ({ id: task.id, task }));
        const { taskList, store } = await openDeviceTaskList({ tasks: earlierTasks ?? tasks, now });
        store.replaceWithServerCopy({
          tasks,
          routines: [{ ...routine, entries }],
          taskViews: [],
          playlists: [],
          blocks: [],
          playedTracks: [],
          labels: queriedLabels,
          history: [newYorkVersion],
          announcementSettings: { announcesFreeTime: true },
          defaultSound: { sound: 'correct', volume: 100 },
          loadedAt: now,
        });
        const { signal } = new AbortController();
        const moment = { history: [newYorkVersion] as [typeof newYorkVersion], now };
        const engineTasks = {
          tasks: tasks.map(task => toCurrentTask(task, moment)),
          dayAndTimeHistory: [newYorkVersion],
          labels: queriedLabels,
          routineTaskIds: routineTasks.map(task => task.id),
          deviceTimeZone: 'America/New_York',
          now,
        };
        const firstQuery = { ...queries[0], search: '' } as (typeof queries)[number];

        for (const query of queries) {
          const range = { start: 0, end: 100 };
          const page = await taskList.readTaskList(query, range, signal);

          expect(page).toEqual(toEngineTaskList(engineTasks, query, range));
        }

        const placedTasks = await taskList.listPlacedTasks(firstQuery, signal);
        const requests = await taskList.listJoinRequests([view], signal);
        const pickedInput = toPickedInput(engineTasks, firstQuery);
        const pickedTasks = toPickedTasks(pickedInput);

        expect(placedTasks).toEqual(pickedTasks.map(({ id, createdAt }) => ({ id, createdAt })));
        expect(requests).toEqual(
          toJoinRequests([view], { ...pickedInput, tasks: engineTasks.tasks })
        );
      }
    );

    await fc.assert(property, { numRuns: 50 });
  });
});

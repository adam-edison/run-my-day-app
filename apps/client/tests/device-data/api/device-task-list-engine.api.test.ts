import { listSkippedTasks } from '@run-my-day/core/skipped-task';
import { toCurrentTask } from '@run-my-day/core/task';
import { toJoinRequests } from '@run-my-day/core/task-view-picker';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { newYorkVersion, openDeviceTaskList } from '../../_fixtures/device-data/device-task-list';
import { queriedLabels } from '../../_fixtures/device-data/label-arbitraries';
import {
  limitedQueries,
  manualViews,
  unlimitedQueries,
} from '../../_fixtures/device-data/list-query-arbitraries';
import { lastTaskRunLists, taskLists } from '../../_fixtures/device-data/task-query-arbitraries';
import {
  toEngineTaskList,
  toListedTasks,
  toPickedInput,
} from '../../_fixtures/task/engine-task-list';

const now = '2026-12-18T15:00:00.000Z';
const routine = {
  id: '6e9d7c1f-9e4b-4b54-9f3a-1b2a5a8b0d22',
  createdAt: '2026-12-01T10:00:00.000Z',
  name: 'Morning',
  isArchived: false,
  lastRunAt: null,
};

const range = { start: 0, end: 100 };
const moment = { history: [newYorkVersion] as [typeof newYorkVersion], now };
const engineMoment = {
  dayAndTimeHistory: [newYorkVersion],
  labels: queriedLabels,
  deviceTimeZone: 'America/New_York',
  now,
};

describe('task list from SQL and from the task view engine', () => {
  it.each([
    { views: 'views without a limit', listQueries: unlimitedQueries, queryCount: 5 },
    { views: 'views with a limit', listQueries: limitedQueries, queryCount: 4 },
  ])(
    'gives the same tasks, order, and counts for any tasks, filter, sort, and search in $views',
    async ({ listQueries, queryCount }) => {
      const queryLists = fc.array(listQueries, { minLength: queryCount, maxLength: queryCount });
      const property = fc.asyncProperty(
        taskLists,
        queryLists,
        lastTaskRunLists,
        async (tasks, queries, lastTaskRuns) => {
          const routineTasks = tasks.slice(0, 4);
          const entries = routineTasks.map(task => ({ id: task.id, task }));
          const routines = [{ ...routine, entries }];
          const { taskList } = await openDeviceTaskList({
            tasks,
            routines,
            labels: queriedLabels,
            lastTaskRuns,
            now,
          });
          const { signal } = new AbortController();
          const engineTasks = {
            ...engineMoment,
            tasks: tasks.map(task => toCurrentTask(task, moment)),
            routineTaskIds: routineTasks.map(task => task.id),
            skippedTasks: listSkippedTasks(lastTaskRuns),
          };

          for (const query of queries) {
            const page = await taskList.readTaskList(query, range, signal);

            expect(page).toEqual(toEngineTaskList(engineTasks, query, range));
          }
        }
      );

      await fc.assert(property, { numRuns: 50 });
    }
  );

  it('gives the same tasks, order, counts, and joined tasks after a newer server copy', async () => {
    const copies = fc.record({
      tasks: taskLists,
      earlierTasks: taskLists,
      lastTaskRuns: lastTaskRunLists,
    });
    const listQueries = fc.oneof(unlimitedQueries, limitedQueries);
    const property = fc.asyncProperty(
      copies,
      listQueries,
      manualViews,
      async ({ tasks, earlierTasks, lastTaskRuns }, anyQuery, view) => {
        const routineTasks = tasks.slice(0, 4);
        const entries = routineTasks.map(task => ({ id: task.id, task }));
        const { taskList, store } = await openDeviceTaskList({ tasks: earlierTasks, now });
        store.replaceWithServerCopy({
          tasks,
          routines: [{ ...routine, entries }],
          taskViews: [],
          playlists: [],
          blocks: [],
          playedTracks: [],
          labels: queriedLabels,
          ownSounds: [],
          lastTaskRuns,
          history: [newYorkVersion],
          announcementSettings: { announcesFreeTime: true },
          defaultSound: { sound: 'correct' },
          loadedAt: now,
        });
        const { signal } = new AbortController();
        const engineTasks = {
          ...engineMoment,
          tasks: tasks.map(task => toCurrentTask(task, moment)),
          routineTaskIds: routineTasks.map(task => task.id),
          skippedTasks: listSkippedTasks(lastTaskRuns),
        };
        const query = { ...anyQuery, search: '' };
        const page = await taskList.readTaskList(query, range, signal);
        const placedTasks = await taskList.listPlacedTasks(query, signal);
        const requests = await taskList.listJoinRequests([view], signal);
        const pickedInput = toPickedInput(engineTasks, query);
        const { tooLong, within, after, notDue } = toListedTasks(engineTasks, query);
        const listed = [...tooLong, ...within, ...after, ...notDue];

        expect(page).toEqual(toEngineTaskList(engineTasks, query, range));
        expect(placedTasks).toEqual(listed.map(({ id, createdAt }) => ({ id, createdAt })));
        expect(requests).toEqual(
          toJoinRequests([view], { ...pickedInput, tasks: engineTasks.tasks })
        );
      }
    );

    await fc.assert(property, { numRuns: 50 });
  });
});

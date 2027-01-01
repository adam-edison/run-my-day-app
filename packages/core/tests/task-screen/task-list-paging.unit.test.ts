import { describe, expect, it } from 'vitest';
import { createActor, waitFor } from 'xstate';

import { createTaskScreenMachine, toTaskScreenState } from '../../src/task-screen/task-screen';
import type { TaskListQuery } from '../../src/task-screen/task-screen';
import { createTaskListApi } from '../_fixtures/task-screen/task-list-api';
import { toTitles } from '../_fixtures/task-view/view-tasks';

const allTasks: TaskListQuery = {
  view: null,
  search: '',
  areDoneAndCanceledShown: false,
  countedViews: [],
};

describe('loading the task list a page at a time', () => {
  it('shows the tasks on the device when the page opens, and the renamed task after the server answers', async () => {
    const { taskListApi, saved } = createTaskListApi(['Pay rent', 'Buy milk']);
    const actor = createActor(createTaskScreenMachine(taskListApi)).start();

    actor.send({ type: 'queried', query: allTasks });
    await waitFor(actor, snapshot => snapshot.matches('ready'));
    const onOpen = toTitles(actor.getSnapshot().context.page?.tasks ?? []);
    saved.titles = ['Pay rent', 'Buy oat milk'];
    actor.send({ type: 'refreshed' });
    await waitFor(actor, snapshot => snapshot.matches('ready'));
    const onAnswer = toTitles(actor.getSnapshot().context.page?.tasks ?? []);

    expect(onOpen).toEqual(['Pay rent', 'Buy milk']);
    expect(onAnswer).toEqual(['Pay rent', 'Buy oat milk']);
  });

  it('reads 100 tasks first, and the next 100 only when more are requested', async () => {
    const { taskListApi, ranges } = createTaskListApi(
      Array.from({ length: 250 }, (_, index) => `Task ${index + 1}`)
    );
    const actor = createActor(createTaskScreenMachine(taskListApi)).start();
    actor.send({ type: 'queried', query: allTasks });
    await waitFor(actor, snapshot => snapshot.matches('ready'));

    expect(ranges).toEqual([{ start: 0, end: 100 }]);

    actor.send({ type: 'moreRequested' });
    await waitFor(actor, snapshot => snapshot.matches('ready'));
    actor.send({ type: 'moreRequested' });
    await waitFor(actor, snapshot => snapshot.matches('ready'));
    actor.send({ type: 'moreRequested' });

    const titles = toTitles(actor.getSnapshot().context.page?.tasks ?? []);
    expect(ranges.slice(1)).toEqual([
      { start: 100, end: 200 },
      { start: 200, end: 300 },
    ]);
    expect(titles).toEqual(Array.from({ length: 250 }, (_, index) => `Task ${index + 1}`));
    expect(actor.getSnapshot().matches('ready')).toBe(true);
  });

  it('reads as many tasks as it shows after a change, and 100 again after a new search', async () => {
    const { taskListApi, ranges } = createTaskListApi(
      Array.from({ length: 250 }, (_, index) => `Task ${index + 1}`)
    );
    const actor = createActor(createTaskScreenMachine(taskListApi)).start();
    actor.send({ type: 'queried', query: allTasks });
    await waitFor(actor, snapshot => snapshot.matches('ready'));
    actor.send({ type: 'moreRequested' });
    await waitFor(actor, snapshot => snapshot.matches('ready'));

    actor.send({ type: 'refreshed' });
    await waitFor(actor, snapshot => snapshot.matches('ready'));
    actor.send({ type: 'queried', query: { ...allTasks, search: 'task' } });
    await waitFor(actor, snapshot => snapshot.matches('ready'));

    expect(ranges.slice(2)).toEqual([
      { start: 0, end: 200 },
      { start: 0, end: 100 },
    ]);
  });

  it('reads enough tasks to show the 251st task, when that task is new and the page shows it', async () => {
    const { taskListApi, saved, ranges } = createTaskListApi(
      Array.from({ length: 250 }, (_, index) => `Task ${index + 1}`)
    );
    const actor = createActor(createTaskScreenMachine(taskListApi)).start();
    actor.send({ type: 'queried', query: allTasks });
    await waitFor(actor, snapshot => snapshot.matches('ready'));

    saved.titles = [...saved.titles, 'Pay rent'];
    actor.send({ type: 'rowRevealed', query: allTasks, index: 250 });
    await waitFor(actor, snapshot => snapshot.matches('ready'));

    const titles = toTitles(actor.getSnapshot().context.page?.tasks ?? []);
    expect(ranges).toEqual([
      { start: 0, end: 100 },
      { start: 0, end: 300 },
    ]);
    expect(titles.at(-1)).toBe('Pay rent');
  });

  it('keeps the 300 tasks of a new list when the page asks for the same list again', async () => {
    const { taskListApi, ranges } = createTaskListApi(
      Array.from({ length: 251 }, (_, index) => `Task ${index + 1}`)
    );
    const actor = createActor(createTaskScreenMachine(taskListApi)).start();
    actor.send({ type: 'queried', query: { ...allTasks, search: 'milk' } });
    await waitFor(actor, snapshot => snapshot.matches('ready'));

    actor.send({ type: 'rowRevealed', query: allTasks, index: 250 });
    actor.send({ type: 'queried', query: allTasks });
    await waitFor(actor, snapshot => snapshot.matches('ready'));

    expect(ranges.at(-1)).toEqual({ start: 0, end: 300 });
  });

  it('does not show fewer tasks when the new task is near the top', async () => {
    const { taskListApi, ranges } = createTaskListApi(
      Array.from({ length: 250 }, (_, index) => `Task ${index + 1}`)
    );
    const actor = createActor(createTaskScreenMachine(taskListApi)).start();
    actor.send({ type: 'queried', query: allTasks });
    await waitFor(actor, snapshot => snapshot.matches('ready'));
    actor.send({ type: 'moreRequested' });
    await waitFor(actor, snapshot => snapshot.matches('ready'));

    actor.send({ type: 'rowRevealed', query: allTasks, index: 3 });
    await waitFor(actor, snapshot => snapshot.matches('ready'));

    expect(ranges.at(-1)).toEqual({ start: 0, end: 200 });
  });

  it('shows a task that is added after the end of a list of exactly 100 tasks was reached', async () => {
    const { taskListApi, saved } = createTaskListApi(
      Array.from({ length: 100 }, (_, index) => `Task ${index + 1}`)
    );
    const actor = createActor(createTaskScreenMachine(taskListApi)).start();
    actor.send({ type: 'queried', query: allTasks });
    await waitFor(actor, snapshot => snapshot.matches('ready'));

    actor.send({ type: 'moreRequested' });
    saved.titles = [...saved.titles, 'Pay rent'];
    actor.send({ type: 'refreshed' });
    await waitFor(actor, snapshot => snapshot.matches('ready'));

    const titles = toTitles(actor.getSnapshot().context.page?.tasks ?? []);
    expect(titles).toHaveLength(101);
    expect(titles.at(-1)).toBe('Pay rent');
  });

  it('still reads the next tasks when a change arrives while they load', async () => {
    const { taskListApi } = createTaskListApi(
      Array.from({ length: 250 }, (_, index) => `Task ${index + 1}`)
    );
    const actor = createActor(createTaskScreenMachine(taskListApi)).start();
    actor.send({ type: 'queried', query: allTasks });
    await waitFor(actor, snapshot => snapshot.matches('ready'));

    actor.send({ type: 'moreRequested' });
    actor.send({ type: 'refreshed' });
    await waitFor(actor, snapshot => snapshot.matches('ready'));

    expect(actor.getSnapshot().context.page?.tasks).toHaveLength(200);
  });

  it('keeps the loaded tasks while a refresh runs, and says when a read fails', async () => {
    const { taskListApi, saved } = createTaskListApi(['Pay rent']);
    const actor = createActor(createTaskScreenMachine(taskListApi)).start();
    actor.send({ type: 'queried', query: allTasks });
    await waitFor(actor, snapshot => snapshot.matches('ready'));

    saved.hasFailed = true;
    actor.send({ type: 'refreshed' });
    const during = toTaskScreenState(actor.getSnapshot());
    await waitFor(actor, snapshot => snapshot.matches('loadFailed'));

    expect(during.phase).toBe('loading');
    expect(toTitles(during.page?.tasks ?? [])).toEqual(['Pay rent']);
    expect(toTaskScreenState(actor.getSnapshot()).phase).toBe('loadFailed');
  });
});

import { assertEvent, assign, fromCallback, setup } from 'xstate';

import { emptyTaskViewFilter, type TaskViewQuery } from '../task-view/task-view.domain';
import { toEditedFilter } from '../task-view-builder/filter-edits.helpers';
import { toEditedSorts } from '../task-view-builder/sort-edits.helpers';
import {
  initialTaskViewPickerContext,
  type TaskViewPickerContext,
  type TaskViewApiInterface,
  type TaskViewPickerEvent,
  type TaskViewPickerMachineTypes,
} from './task-view-picker.domain';

export function createTaskViewPickerMachine(taskViewApi: TaskViewApiInterface) {
  return setup({
    types: {} as TaskViewPickerMachineTypes,
    actors: { loadTaskViews: createTaskViewLoadRequest(taskViewApi) },
    actions: {
      recordLoadedViews: assign(({ context, event }) => {
        assertEvent(event, 'loaded');
        const { taskViews, routineTaskIds } = event;
        const isChosenViewKept = taskViews.some(view => view.id === context.chosenViewId);
        const chosenViewId = isChosenViewKept ? context.chosenViewId : null;
        return { taskViews, routineTaskIds, chosenViewId };
      }),
      recordChosenView: assign(({ event }) => {
        assertEvent(event, 'viewChosen');
        return { chosenViewId: event.id, draft: null };
      }),
      recordSearch: assign(({ event }) => {
        assertEvent(event, 'searched');
        return { search: event.search };
      }),
      recordFilterEdit: assign(({ context, event }) => {
        assertEvent(event, 'filterEdited');
        const query = toDraftQuery(context);
        const filter = toEditedFilter(query.filter, event.edit);
        return { draft: { ...query, filter } };
      }),
      recordSortsEdit: assign(({ context, event }) => {
        assertEvent(event, 'sortsEdited');
        const query = toDraftQuery(context);
        const sorts = toEditedSorts(query.sorts, event.edit);
        return { draft: { ...query, sorts } };
      }),
      recordFind: assign(({ event }) => {
        assertEvent(event, 'viewsFound');
        return { find: event.find };
      }),
    },
  }).createMachine({
    context: initialTaskViewPickerContext,
    initial: 'loading',
    on: {
      viewChosen: { actions: 'recordChosenView' },
      searched: { actions: 'recordSearch' },
      viewsFound: { actions: 'recordFind' },
      filterEdited: { actions: 'recordFilterEdit' },
      sortsEdited: { actions: 'recordSortsEdit' },
    },
    states: {
      loading: {
        invoke: { src: 'loadTaskViews' },
        on: {
          loaded: { target: 'ready', actions: 'recordLoadedViews' },
          loadFailed: 'loadFailed',
        },
      },
      loadFailed: { on: { refreshed: 'loading' } },
      ready: { on: { refreshed: 'loading' } },
    },
  });
}

function toDraftQuery({ draft, taskViews, chosenViewId }: TaskViewPickerContext): TaskViewQuery {
  const chosenView = taskViews.find(view => view.id === chosenViewId);
  const { filter, sorts } = draft ?? chosenView ?? { filter: emptyTaskViewFilter, sorts: [] };
  return { filter, sorts };
}

function createTaskViewLoadRequest(taskViewApi: TaskViewApiInterface) {
  return fromCallback<TaskViewPickerEvent>(({ sendBack }) => {
    const controller = new AbortController();
    const answer = attemptTaskViewLoad(taskViewApi, controller.signal);
    void answer.then(sendBack);

    return () => controller.abort();
  });
}

async function attemptTaskViewLoad(
  taskViewApi: TaskViewApiInterface,
  signal: AbortSignal
): Promise<TaskViewPickerEvent> {
  try {
    const viewList = taskViewApi.listTaskViews(signal);
    const routineTaskIdList = taskViewApi.listRoutineTaskIds(signal);
    const [taskViews, routineTaskIds] = await Promise.all([viewList, routineTaskIdList]);
    return { type: 'loaded', taskViews, routineTaskIds };
  } catch {
    return { type: 'loadFailed' };
  }
}

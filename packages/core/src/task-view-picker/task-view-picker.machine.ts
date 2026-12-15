import { assertEvent, assign, fromCallback, setup } from 'xstate';

import { toEditedFilter } from '../task-view-builder/filter-edits.helpers';
import { toEditedSorts } from '../task-view-builder/sort-edits.helpers';
import { toDraftQuery } from './picked-tasks.helpers';
import { createTaskViewSaveRequest, toSaveProblems } from './task-view-save.helpers';
import {
  initialTaskViewPickerContext,
  type TaskViewApiInterface,
  type TaskViewPickerEvent,
  type TaskViewPickerMachineTypes,
} from './task-view-picker.domain';

const saveFailedMessage = 'Could not save the view. Try again.';

export function createTaskViewPickerMachine(taskViewApi: TaskViewApiInterface) {
  return setup({
    types: {} as TaskViewPickerMachineTypes,
    actors: {
      loadTaskViews: createTaskViewLoadRequest(taskViewApi),
      saveTaskView: createTaskViewSaveRequest(taskViewApi),
    },
    guards: {
      canSave: ({ context, event }) => {
        assertEvent(event, 'saveRequested');
        const query = toDraftQuery(context);
        return toSaveProblems(event.name, query).length === 0;
      },
    },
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
      recordSaveProblems: assign(({ context, event }) => {
        assertEvent(event, 'saveRequested');
        const query = toDraftQuery(context);
        return { saveName: event.name, saveProblems: toSaveProblems(event.name, query) };
      }),
      recordSaveName: assign(({ event }) => {
        assertEvent(event, 'saveRequested');
        return { saveName: event.name, saveProblems: [] };
      }),
      recordCreatedView: assign(({ context, event }) => {
        assertEvent(event, 'viewCreated');
        const draft = toDraftQuery(context);
        return {
          taskViews: [...context.taskViews, event.view],
          chosenViewId: event.view.id,
          draft,
        };
      }),
      recordSavedView: assign(({ context, event }) => {
        assertEvent(event, 'viewSaved');
        const { view } = event;
        const taskViews = context.taskViews.map(item => (item.id === view.id ? view : item));
        return { taskViews, chosenViewId: view.id, draft: null, saveName: '', isSaveOpen: false };
      }),
      openSave: assign({ isSaveOpen: true, saveProblems: [] }),
      closeSave: assign({ isSaveOpen: false, saveProblems: [] }),
      recordSaveFailure: assign({ saveProblems: [saveFailedMessage] }),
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
      ready: {
        on: {
          refreshed: 'loading',
          saveOpened: { actions: 'openSave' },
          saveClosed: { actions: 'closeSave' },
          saveRequested: [
            { guard: 'canSave', target: 'saving', actions: 'recordSaveName' },
            { actions: 'recordSaveProblems' },
          ],
        },
      },
      saving: {
        invoke: {
          src: 'saveTaskView',
          input: ({ context }) => ({
            name: context.saveName,
            query: toDraftQuery(context),
            viewId: context.taskViews.some(view => view.id === context.chosenViewId)
              ? context.chosenViewId
              : null,
          }),
        },
        on: {
          viewCreated: { actions: 'recordCreatedView' },
          viewSaved: { target: 'ready', actions: 'recordSavedView' },
          saveFailed: { target: 'ready', actions: 'recordSaveFailure' },
        },
      },
    },
  });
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

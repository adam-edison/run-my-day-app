import { assertEvent, assign, fromCallback, not, raise, setup, stateIn } from 'xstate';

import { toEditedFilter } from '../task-view-builder/filter-edits.helpers';
import { toEditedSorts } from '../task-view-builder/sort-edits.helpers';
import { isChosenViewSaved, toDraftQuery } from './picked-tasks.helpers';
import {
  createTaskViewAutosaveRequest,
  isDraftSaved,
  isDraftSent,
  isDraftUnfinished,
  taskViewAutosaveRegion,
  toAutosavedViews,
  toRestoredEdit,
  toUnsavedView,
} from './task-view-autosave.helpers';
import {
  createTaskViewSaveRequest,
  isNewViewReady,
  toCreatedView,
  toNewViewInput,
  toNewViewProblems,
  toSavedNewView,
} from './task-view-save.helpers';
import {
  initialTaskViewPickerContext,
  type TaskViewApiInterface,
  type TaskViewPickerEvent,
  type TaskViewPickerMachineTypes,
  taskViewRetryDelayMilliseconds,
  taskViewSaveDelayMilliseconds,
} from './task-view-picker.domain';

const isCreating = stateIn({ ready: { create: 'creating' } });

export function createTaskViewPickerMachine(taskViewApi: TaskViewApiInterface) {
  return setup({
    types: {} as TaskViewPickerMachineTypes,
    actors: {
      loadTaskViews: createTaskViewLoadRequest(taskViewApi),
      saveTaskView: createTaskViewSaveRequest(taskViewApi),
      autosaveTaskView: createTaskViewAutosaveRequest(taskViewApi),
    },
    delays: {
      taskViewSaveDelay: taskViewSaveDelayMilliseconds,
      taskViewRetryDelay: taskViewRetryDelayMilliseconds,
    },
    guards: {
      isNewViewReady,
      isOnAllTasks: ({ context }) => !isChosenViewSaved(context),
      isOnSavedView: ({ context }) => isChosenViewSaved(context),
      isNotCreating: not(isCreating),
      isDraftSaved,
      isDraftSent,
      isDraftUnfinished,
    },
    actions: {
      recordLoadedViews: assign(({ context, event }) => {
        assertEvent(event, 'loaded');
        const { taskViews, routineTaskIds } = event;
        const isChosenViewKept = taskViews.some(view => view.id === context.chosenViewId);
        const chosenViewId = isChosenViewKept ? context.chosenViewId : null;
        return { taskViews, routineTaskIds, chosenViewId };
      }),
      recordChosenView: assign(({ context, event }) => {
        assertEvent(event, 'viewChosen');
        const view = context.taskViews.find(item => item.id === event.id);
        const openedQuery = view === undefined ? null : { filter: view.filter, sorts: view.sorts };
        return { chosenViewId: event.id, draft: null, openedQuery };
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
      resetDraft: assign(({ context }) => ({ draft: context.openedQuery })),
      announceDraftChange: raise({ type: 'draftChanged' }),
      clearDraft: assign({ draft: null, unsavedView: null }),
      recordUnsavedView: assign(toUnsavedView),
      recordRestoredEdit: assign(toRestoredEdit),
      recordAutosavedView: assign(toAutosavedViews),
      recordNewViewProblems: assign(toNewViewProblems),
      clearSaveProblems: assign({ saveProblems: [], hasSaveFailed: false }),
      recordSaveName: assign(({ event }) => {
        assertEvent(event, 'saveNameChanged');
        return { saveName: event.name };
      }),
      recordCreatedView: assign(toCreatedView),
      recordSavedView: assign(toSavedNewView),
      openSave: assign({ isSaveOpen: true, saveProblems: [], hasSaveFailed: false }),
      closeSave: assign({ isSaveOpen: false }),
      recordSaveFailure: assign({ hasSaveFailed: true }),
      recordFind: assign(({ event }) => {
        assertEvent(event, 'viewsFound');
        return { find: event.find };
      }),
    },
  }).createMachine({
    id: 'taskViewPicker',
    context: initialTaskViewPickerContext,
    initial: 'loading',
    on: {
      viewChosen: { actions: 'recordChosenView' },
      searched: { actions: 'recordSearch' },
      viewsFound: { actions: 'recordFind' },
      filterEdited: { actions: ['recordFilterEdit', 'announceDraftChange'] },
      sortsEdited: { actions: ['recordSortsEdit', 'announceDraftChange'] },
      viewReset: { actions: ['resetDraft', 'announceDraftChange'] },
      editRestored: { actions: ['recordRestoredEdit', 'announceDraftChange'] },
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
        type: 'parallel',
        states: {
          create: {
            initial: 'idle',
            on: {
              saveOpened: { actions: 'openSave' },
              saveClosed: { actions: 'closeSave' },
              saveNameChanged: { actions: 'recordSaveName' },
            },
            states: {
              idle: {
                on: {
                  saveRequested: [
                    { guard: 'isNewViewReady', target: 'creating', actions: 'clearSaveProblems' },
                    { actions: 'recordNewViewProblems' },
                  ],
                },
              },
              creating: {
                invoke: { src: 'saveTaskView', input: toNewViewInput },
                on: {
                  viewCreated: { actions: 'recordCreatedView' },
                  viewSaved: { target: 'idle', actions: 'recordSavedView' },
                  saveFailed: [
                    {
                      guard: 'isOnSavedView',
                      target: 'idle',
                      actions: ['closeSave', 'announceDraftChange'],
                    },
                    { target: 'idle', actions: 'recordSaveFailure' },
                  ],
                },
              },
            },
          },
          autosave: taskViewAutosaveRegion,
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

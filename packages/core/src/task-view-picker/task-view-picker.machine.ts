import { assertEvent, assign, not, or, raise, setup, stateIn } from 'xstate';

import { toEditedFilter } from '../task-view-builder/filter-edits.helpers';
import { toEditedSorts } from '../list-query/sort-edits.helpers';
import { isChosenViewSaved, toChosenView, toDraftQuery } from './picked-tasks.helpers';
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
  createTaskViewDeleteRequest,
  createTaskViewRenameRequest,
  isDeleteOpen,
  isRenameReady,
  isUnsavedViewDeleting,
  taskViewDeleteRegion,
  taskViewRenameRegion,
  toAutosaveMissing,
  toDeletedViews,
  toOpenedDelete,
  toKeptRename,
  toOpenedRename,
  toRenamedViews,
  toRenameMissing,
  toRenameName,
  toRenameProblem,
} from './task-view-manage.helpers';
import { createTaskViewLoadRequest, toLoadedViews } from './task-view-load.helpers';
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
  type TaskViewPickerMachineTypes,
  taskViewRetryDelayMilliseconds,
  taskViewSaveDelayMilliseconds,
} from './task-view-picker.domain';

const isCreating = stateIn({ ready: { create: 'creating' } });

const isRenaming = stateIn({ ready: { rename: 'renaming' } });

const isDeleting = stateIn({ ready: { delete: 'deleting' } });

const isBusy = or([isCreating, isRenaming, isDeleting]);

export function createTaskViewPickerMachine(taskViewApi: TaskViewApiInterface) {
  return setup({
    types: {} as TaskViewPickerMachineTypes,
    actors: {
      loadTaskViews: createTaskViewLoadRequest(taskViewApi),
      saveTaskView: createTaskViewSaveRequest(taskViewApi),
      autosaveTaskView: createTaskViewAutosaveRequest(taskViewApi),
      renameTaskView: createTaskViewRenameRequest(taskViewApi),
      deleteTaskView: createTaskViewDeleteRequest(taskViewApi),
    },
    delays: {
      taskViewSaveDelay: taskViewSaveDelayMilliseconds,
      taskViewRetryDelay: taskViewRetryDelayMilliseconds,
    },
    guards: {
      isNewViewReady,
      isOnAllTasks: ({ context }) => !isChosenViewSaved(context),
      isOnSavedView: ({ context }) => isChosenViewSaved(context),
      isNotBusy: not(isBusy),
      isRenameReady,
      isDeleteOpen,
      isUnsavedViewDeleting,
      isDraftSaved,
      isDraftSent,
      isDraftUnfinished,
    },
    actions: {
      recordLoadedViews: assign(toLoadedViews),
      recordChosenView: assign(toChosenView),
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
      recordAutosaveMissing: assign(toAutosaveMissing),
      openRename: assign(toOpenedRename),
      closeRename: assign({ renamingViewId: null, renameName: '', isRenamedViewMissing: false }),
      keepRename: assign(toKeptRename),
      recordRenameName: assign(toRenameName),
      recordRenameProblem: assign(toRenameProblem),
      clearRenameProblem: assign({ renameProblem: null, hasRenameFailed: false }),
      recordRenamedView: assign(toRenamedViews),
      recordRenameMissing: assign(toRenameMissing),
      recordRenameFailure: assign({ hasRenameFailed: true }),
      openDelete: assign(toOpenedDelete),
      closeDelete: assign({ deletingViewId: null, hasDeleteFailed: false }),
      recordDeletedView: assign(toDeletedViews),
      recordDeleteFailure: assign({ hasDeleteFailed: true }),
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
          rename: taskViewRenameRegion,
          delete: taskViewDeleteRegion,
        },
      },
    },
  });
}

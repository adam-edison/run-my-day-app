import {
  isTaskViewSavePending,
  isViewChangedSinceOpened,
  saveTaskViewOrder,
  type TaskViewApiInterface,
  type TaskViewPickerActorRef,
  type TaskViewPickerSnapshot,
  toPendingTaskViewSave,
  toTaskViewPickerPhase,
  toTaskViewSaveStatus,
} from '@run-my-day/core/task-view-picker';
import { useCallback, useContext, useEffect } from 'react';
import { AppState } from 'react-native';

import { ConnectionContext } from '../../connection/connection.context';
import { useRecordedRefusal } from '../../device-data/hooks/use-recorded-refusal.hook';
import type { ViewAutosaveProps } from '../task-view.domain';
import {
  VIEW_DELETED_ELSEWHERE_MESSAGE,
  VIEW_SAVE_STATUS_TEXTS,
  VIEW_SAVED_ON_DEVICE_TEXT,
} from '../task-view.messages';

export function useTaskViewSaving(
  snapshot: TaskViewPickerSnapshot,
  actorRef: TaskViewPickerActorRef,
  taskViewApi: TaskViewApiInterface
): ViewAutosaveProps {
  const { context } = snapshot;
  const connection = useContext(ConnectionContext);
  const isReady = toTaskViewPickerPhase(snapshot) === 'ready';
  const showRefusal = useCallback(() => actorRef.send({ type: 'saveRefused' }), [actorRef]);
  const isViewOpen = isReady && context.chosenViewId !== null;
  useRecordedRefusal(context.chosenViewId ?? '', isViewOpen, showRefusal);
  useSaveOnHide(actorRef);
  useSaveOnLeave(actorRef, taskViewApi);

  const status = toTaskViewSaveStatus(snapshot);
  const isResetShown = isViewChangedSinceOpened(context);
  const isStatusShown = isResetShown || status !== 'saved';
  const isWaitingToSend = connection.status === 'offline' && status === 'saved';
  const text = isWaitingToSend ? VIEW_SAVED_ON_DEVICE_TEXT : VIEW_SAVE_STATUS_TEXTS[status];
  const statusText = isStatusShown ? text : null;
  return {
    statusText: context.isDeletedElsewhere ? VIEW_DELETED_ELSEWHERE_MESSAGE : statusText,
    isResetShown,
    onReset: () => actorRef.send({ type: 'viewReset' }),
  };
}

function useSaveOnHide(actorRef: TaskViewPickerActorRef): void {
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state !== 'active') {
        actorRef.send({ type: 'pageHidden' });
      }
    });
    return () => subscription.remove();
  }, [actorRef]);
}

function useSaveOnLeave(actorRef: TaskViewPickerActorRef, taskViewApi: TaskViewApiInterface): void {
  useEffect(
    () => () => {
      const snapshot = actorRef.getSnapshot();
      const isPending = isTaskViewSavePending(snapshot);
      const requests = toPendingTaskViewSave(snapshot.context, isPending);
      const { signal } = new AbortController();
      for (const request of requests) {
        void taskViewApi.updateTaskView(request, signal).catch(() => undefined);
      }

      for (const change of snapshot.context.unsavedOrders) {
        void saveTaskViewOrder(taskViewApi, change, signal).catch(() => undefined);
      }
    },
    [actorRef, taskViewApi]
  );
}

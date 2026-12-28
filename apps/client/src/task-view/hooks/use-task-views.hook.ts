import {
  builtInTaskViews,
  createTaskViewPickerMachine,
  toShownQuery,
  toTaskViewPickerPhase,
} from '@run-my-day/core/task-view-picker';
import { useMachine } from '@xstate/react';
import { useCallback, useEffect, useState } from 'react';

import { useAppClients } from '../../app.context';
import { useLabelChange } from '../../label/hooks/use-label-change.hook';
import { useLabels } from '../../label/hooks/use-labels.hook';
import { useRefreshOnReturn } from '../../navigation/hooks/use-refresh-on-return.hook';
import type { TaskViewListQuery } from '../task-view.domain';
import { useKeptTaskViewEdit } from './use-kept-task-view-edit.hook';
import { useTaskViewSaving } from './use-task-view-saving.hook';

export function useTaskViews() {
  const { taskViewApi } = useAppClients();
  const [machine] = useState(() => createTaskViewPickerMachine(taskViewApi));
  const [snapshot, send, actorRef] = useMachine(machine);
  const viewAutosaveProps = useTaskViewSaving(snapshot, actorRef, taskViewApi);
  const refresh = useCallback(() => send({ type: 'refreshed' }), [send]);
  useRefreshOnReturn(refresh);
  const labelList = useLabels();
  const { labels } = labelList;

  useEffect(() => {
    send({ type: 'labelsLoaded', labels });
  }, [labels, send]);
  useLabelChange(labelList, refresh);
  const areViewsReady = toTaskViewPickerPhase(snapshot) === 'ready';
  useKeptTaskViewEdit(snapshot, actorRef, areViewsReady && labelList.phase !== 'loading');

  const { taskViews, search } = snapshot.context;
  const shownQuery = toShownQuery(snapshot.context);
  const countedViews = [...builtInTaskViews, ...taskViews];
  const listQuery: TaskViewListQuery = {
    view: shownQuery.isQueried ? shownQuery.query : null,
    search,
    countedViews: countedViews.map(({ id, filter }) => ({ id, filter })),
  };

  return {
    snapshot,
    send,
    actorRef,
    refresh,
    labelList,
    viewAutosaveProps,
    shownQuery,
    listQuery,
  };
}

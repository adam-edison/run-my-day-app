import { isSentWithoutChangeId } from '@run-my-day/core/sync';

import type {
  ChangeSenders,
  DeviceServerApis,
  RequestChange,
  ServerResult,
} from './device-data.domain';

export function sendChange(
  serverApis: DeviceServerApis,
  { id, change }: { id: string; change: RequestChange },
  signal: AbortSignal
): Promise<ServerResult> {
  const { taskApi, routineApi, taskViewApi, labelApi } = serverApis;
  const { playlistApi, runLogApi, trackPlayApi } = serverApis;
  const senders: ChangeSenders = {
    createTask: request => taskApi.createTask(request, signal),
    updateTask: request => taskApi.saveTask(request, signal),
    markStepDone: request => taskApi.markStepDone(request, signal),
    setStepReady: request => taskApi.setStepReady(request, signal),
    completeTask: request => taskApi.completeTask(request, signal),
    restoreProgress: request => taskApi.restoreProgress(request, signal),
    moveToNextDate: request => taskApi.moveToNextDate(request, signal),
    undoCompletion: request => taskApi.undoCompletion(request, signal),
    createRoutine: request => routineApi.createRoutine(request, signal),
    updateRoutine: request => routineApi.saveRoutine(request, signal),
    archiveRoutine: request => routineApi.archiveRoutine(request, signal),
    restoreRoutine: request => routineApi.restoreRoutine(request, signal),
    createTaskView: request => taskViewApi.createTaskView(request, signal),
    updateTaskView: request => taskViewApi.updateTaskView(request, signal),
    renameTaskView: request => taskViewApi.renameTaskView(request, signal),
    saveManualOrder: request => taskViewApi.saveManualOrder(request, signal),
    addToManualOrder: request => taskViewApi.addToManualOrder(request, signal),
    deleteTaskView: request => taskViewApi.deleteTaskView(request, signal),
    createPlaylist: request => playlistApi.createPlaylist(request, signal),
    updatePlaylist: request => playlistApi.savePlaylist(request, signal),
    archivePlaylist: request => playlistApi.archivePlaylist(request, signal),
    restorePlaylist: request => playlistApi.restorePlaylist(request, signal),
    createLabel: request => labelApi.createLabel(request, signal),
    updateLabel: request => labelApi.updateLabel(request, signal),
    moveLabel: request => labelApi.moveLabel(request, signal),
    deleteLabel: request => labelApi.deleteLabel(request, signal),
    recordRunStart: request => runLogApi.recordRunStart(request, signal),
    recordRunEnd: request => runLogApi.recordRunEnd(request, signal),
    recordPlay: request => trackPlayApi.recordPlay(request, signal),
  };
  const send = senders[change.type] as (request: RequestChange['request']) => Promise<ServerResult>;
  return send(isSentWithoutChangeId(change) ? change.request : { ...change.request, changeId: id });
}

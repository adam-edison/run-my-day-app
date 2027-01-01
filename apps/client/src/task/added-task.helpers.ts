import type { TaskListQuery } from '@run-my-day/core/task-screen';
import { isNewViewEdited } from '@run-my-day/core/task-view-picker';

import type { AddedTaskReveal } from './added-task.domain';

export async function revealAddedTask(reveal: AddedTaskReveal): Promise<void> {
  const { query, send, actorRef, signal } = reveal;
  const openQuery = { ...query, search: '' };
  const openIndex = await revealInList(reveal, openQuery);
  const { context } = actorRef.getSnapshot();
  const isViewUnedited = context.chosenViewId !== null && !isNewViewEdited(context);

  if (openIndex < 0 && isViewUnedited && !signal.aborted) {
    send({ type: 'viewChosen', id: null });
    await revealInList(reveal, { ...openQuery, view: null });
  }
}

async function revealInList(
  { taskListApi, addedId, signal, onRevealRow }: AddedTaskReveal,
  query: TaskListQuery
): Promise<number> {
  const placedTasks = await taskListApi.listPlacedTasks(query, signal);
  const index = placedTasks.findIndex(task => task.id === addedId);

  if (index >= 0 && !signal.aborted) {
    onRevealRow(query, index);
  }

  return index;
}

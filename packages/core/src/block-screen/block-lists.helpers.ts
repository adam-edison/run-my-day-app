import type { BlockScreenApis, BlockScreenLists } from './block-screen.domain';

export async function loadBlockLists(
  apis: BlockScreenApis,
  signal: AbortSignal
): Promise<BlockScreenLists> {
  const [blocks, routines, tasks, taskViews, labels, calendarRead, dayAndTimeHistory] =
    await Promise.all([
      apis.blockApi.listBlocks(signal),
      apis.routineApi.listRoutines(signal),
      apis.taskApi.listTasks(signal),
      apis.taskViewApi.listTaskViews(signal),
      apis.labelApi.listLabels(signal),
      apis.calendarApi.findEvents(),
      apis.dayAndTimeApi.listDayAndTimeHistory(signal),
    ] as const);
  return { blocks, routines, tasks, taskViews, labels, calendarRead, dayAndTimeHistory };
}

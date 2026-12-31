import type { BlockScreenApis, BlockScreenLists } from './block-screen.domain';

export async function loadBlockLists(
  apis: BlockScreenApis,
  signal: AbortSignal
): Promise<BlockScreenLists> {
  const blocks = await apis.blockApi.listBlocks(signal);
  const lists = await loadListsBesideBlocks(apis, signal);
  return { ...lists, blocks };
}

export async function loadDayLists(
  apis: BlockScreenApis,
  signal: AbortSignal
): Promise<BlockScreenLists> {
  const lists = await loadListsBesideBlocks(apis, signal);
  const blocks = await apis.blockApi.listBlocks(signal).catch(() => []);
  return { ...lists, blocks };
}

async function loadListsBesideBlocks(
  apis: BlockScreenApis,
  signal: AbortSignal
): Promise<Omit<BlockScreenLists, 'blocks'>> {
  const [routines, tasks, taskViews, labels, calendarRead, dayAndTimeHistory] = await Promise.all([
    apis.routineApi.listRoutines(signal),
    apis.taskApi.listTasks(signal),
    apis.taskViewApi.listTaskViews(signal),
    apis.labelApi.listLabels(signal),
    apis.calendarApi.findEvents(signal),
    apis.dayAndTimeApi.listDayAndTimeHistory(signal),
  ] as const);
  return { routines, tasks, taskViews, labels, calendarRead, dayAndTimeHistory };
}

import { openTaskApi } from '../task/task-api';

interface RoutineBody {
  name: string;
  entries: { task: { title: string } }[];
}

export function openRoutineApi(userId: string) {
  return openTaskApi(userId).set('X-CSRF-Token', 'orpc');
}

export function toEntryTitles(routine: RoutineBody): string[] {
  return routine.entries.map(entry => entry.task.title);
}

export function toRoutineTaskTitles(routines: RoutineBody[]) {
  return routines.map(routine => ({ name: routine.name, tasks: toEntryTitles(routine) }));
}

type RoutineClient = ReturnType<typeof openRoutineApi>;

interface RoutineSave {
  id: string;
  name: string;
  entries: object[];
}

export async function addTaskWithEstimate(
  client: RoutineClient,
  title: string,
  estimateSeconds: number
) {
  const created = await client.post('/rpc/tasks/create').send({ json: { title } });
  const { id } = created.body.json;
  const steps = [{ title, estimateSeconds, groupId: null }];
  const update = { id, title, steps, due: null, repeat: null, editEventId: null };
  await client.post('/rpc/tasks/update').send({ json: update });
  return id as string;
}

export async function addRoutine(client: RoutineClient, name: string) {
  const created = await client.post('/rpc/routines/create').send({ json: { name } });
  return created.body.json.id as string;
}

export function saveRoutine(client: RoutineClient, routine: RoutineSave) {
  return client.post('/rpc/routines/update').send({ json: routine });
}

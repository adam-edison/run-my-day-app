import { openTaskApi } from '../task/task-api';

interface ProjectBody {
  name: string;
  tasks: { title: string }[];
}

type ProjectClient = ReturnType<typeof openProjectApi>;

export function openProjectApi(userId: string) {
  return openTaskApi(userId).set('X-CSRF-Token', 'orpc');
}

export function toTaskTitles(project: ProjectBody): string[] {
  return project.tasks.map(task => task.title);
}

export async function createTasks(client: ProjectClient, titles: string[]): Promise<string[]> {
  const taskIds: string[] = [];

  for (const title of titles) {
    const create = await client.post('/rpc/tasks/create').send({ json: { title } });
    taskIds.push(create.body.json.id);
  }

  return taskIds;
}

export function saveProjectTasks(
  client: ProjectClient,
  project: { id: string; name: string },
  taskIds: string[]
) {
  const update = toProjectUpdate(project.name, taskIds);
  return client.post('/rpc/projects/update').send({ json: { id: project.id, ...update } });
}

export function toProjectUpdate(name: string, taskIds: string[]) {
  const tasks = taskIds.map(taskId => ({ taskId }));
  return { name, order: 'inOrder', startDate: null, tasks };
}

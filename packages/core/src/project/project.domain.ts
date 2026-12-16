import { z } from 'zod';

import {
  createRequiredTextSchemas,
  dueDateSchema,
  type Task,
  taskSchema,
} from '../task/task.domain';

const nameSchemas = createRequiredTextSchemas('name');

export const projectNameSchema = nameSchemas.request;

export const projectOrderSchema = z.enum(['inOrder', 'anyOrder']);

export const repeatedProjectTaskMessage = 'A task can be in a project only once.';

export const createProjectRequestSchema = z.strictObject({ name: projectNameSchema });

export const projectIdRequestSchema = z.strictObject({ id: z.uuid() });

export const projectTaskRequestSchema = z.strictObject({ taskId: z.uuid() });

export const updateProjectRequestSchema = projectIdRequestSchema.extend({
  name: projectNameSchema,
  order: projectOrderSchema,
  startDate: dueDateSchema.nullable(),
  tasks: z.array(projectTaskRequestSchema).refine(hasUniqueTaskIds, repeatedProjectTaskMessage),
});

export const projectSchema = z.strictObject({
  id: z.uuid(),
  createdAt: z.iso.datetime(),
  name: nameSchemas.stored,
  order: projectOrderSchema,
  startDate: dueDateSchema.nullable(),
  tasks: z.array(taskSchema),
});

export const projectListSchema = z.array(projectSchema);

export type ProjectOrder = z.infer<typeof projectOrderSchema>;

export type CreateProjectRequest = z.infer<typeof createProjectRequestSchema>;

export type ProjectIdRequest = z.infer<typeof projectIdRequestSchema>;

export type ProjectTaskRequest = z.infer<typeof projectTaskRequestSchema>;

export type UpdateProjectRequest = z.infer<typeof updateProjectRequestSchema>;

export type Project = z.infer<typeof projectSchema>;

export interface OrderedProject {
  order: ProjectOrder;
  tasks: Pick<Task, 'id' | 'status'>[];
}

function hasUniqueTaskIds(tasks: ProjectTaskRequest[]): boolean {
  const taskIdList = tasks.map(task => task.taskId);
  const taskIds = new Set(taskIdList);
  return taskIds.size === tasks.length;
}

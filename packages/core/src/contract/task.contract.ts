import { oc } from '@orpc/contract';
import { z } from 'zod';

import {
  completeTaskRequestSchema,
  interruptStepRequestSchema,
  setStepReadyRequestSchema,
} from '../task/task-change.domain';
import { createTaskRequestSchema } from '../task/task-create.domain';
import {
  markStepDoneRequestSchema,
  nextDateRequestSchema,
  restoreProgressRequestSchema,
  taskIdRequestSchema,
  undoCompletionRequestSchema,
  updateTaskRequestSchema,
} from '../task/task-request.domain';
import { savedTaskSchema, taskListSchema, taskSchema } from '../task/task.domain';

export const taskContract = {
  create: oc
    .route({ method: 'POST', path: '/tasks', summary: 'Add a task' })
    .input(createTaskRequestSchema)
    .output(taskSchema),
  list: oc
    .route({ method: 'GET', path: '/tasks', summary: 'List the signed-in user’s tasks' })
    .input(z.strictObject({}))
    .output(taskListSchema),
  get: oc
    .route({ method: 'GET', path: '/tasks/{id}', summary: 'Get a task' })
    .input(taskIdRequestSchema)
    .output(taskSchema),
  update: oc
    .route({
      method: 'PATCH',
      path: '/tasks/{id}',
      summary: 'Save the changed fields and steps of a task',
    })
    .input(updateTaskRequestSchema)
    .output(savedTaskSchema),
  markStepDone: oc
    .route({
      method: 'POST',
      path: '/tasks/{id}/steps/{stepId}/done',
      summary: 'Mark a step done by hand with its time spent',
    })
    .input(markStepDoneRequestSchema)
    .output(taskSchema),
  setStepReady: oc
    .route({
      method: 'POST',
      path: '/tasks/{id}/steps/{stepId}/ready',
      summary: 'Set a done step back to Ready, and open its Done task again',
    })
    .input(setStepReadyRequestSchema)
    .output(taskSchema),
  interruptStep: oc
    .route({
      method: 'POST',
      path: '/tasks/{id}/steps/{stepId}/interrupted',
      summary: 'Keep the elapsed time of a step that its block stopped partway',
    })
    .input(interruptStepRequestSchema)
    .output(taskSchema),
  restoreProgress: oc
    .route({
      method: 'PUT',
      path: '/tasks/{id}/progress',
      summary: "Restore a task's status and its steps' statuses and times spent",
    })
    .input(restoreProgressRequestSchema)
    .output(taskSchema),
  moveToNextDate: oc
    .route({
      method: 'POST',
      path: '/tasks/{id}/next-date',
      summary: 'Move a recurring task to its next due date without completing it',
    })
    .input(nextDateRequestSchema)
    .output(taskSchema),
  undoCompletion: oc
    .route({
      method: 'POST',
      path: '/tasks/{id}/completions/{completionId}/undo',
      summary: 'Undo one step done, completion, date move, or archive, and keep other changes',
    })
    .input(undoCompletionRequestSchema)
    .output(taskSchema),
  complete: oc
    .route({
      method: 'POST',
      path: '/tasks/{id}/complete',
      summary: 'Complete a task by hand, finishing its open steps or keeping them open',
    })
    .input(completeTaskRequestSchema)
    .output(taskSchema),
};

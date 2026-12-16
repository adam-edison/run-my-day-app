import { oc } from '@orpc/contract';
import { z } from 'zod';

import {
  createProjectRequestSchema,
  projectIdRequestSchema,
  projectListSchema,
  projectSchema,
  updateProjectRequestSchema,
} from '../project/project.domain';

export const projectContract = {
  create: oc
    .route({ method: 'POST', path: '/projects', summary: 'Add a project' })
    .input(createProjectRequestSchema)
    .output(projectSchema),
  list: oc
    .route({ method: 'GET', path: '/projects', summary: 'List the signed-in user’s projects' })
    .input(z.strictObject({}))
    .output(projectListSchema),
  get: oc
    .route({ method: 'GET', path: '/projects/{id}', summary: 'Get a project' })
    .input(projectIdRequestSchema)
    .output(projectSchema),
  update: oc
    .route({
      method: 'PATCH',
      path: '/projects/{id}',
      summary: "Save a project's name, order setting, start date, and ordered one-time tasks",
    })
    .input(updateProjectRequestSchema)
    .output(projectSchema),
  delete: oc
    .route({
      method: 'DELETE',
      path: '/projects/{id}',
      summary: 'Delete a project and its tasks',
    })
    .input(projectIdRequestSchema)
    .output(z.strictObject({})),
};

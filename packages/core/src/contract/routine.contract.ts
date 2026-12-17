import { oc } from '@orpc/contract';
import { z } from 'zod';

import {
  createRoutineRequestSchema,
  routineChangeRequestSchema,
  routineIdRequestSchema,
  routineListSchema,
  routineSchema,
  updateRoutineRequestSchema,
} from '../routine/routine.domain';

export const routineContract = {
  create: oc
    .route({ method: 'POST', path: '/routines', summary: 'Add a routine' })
    .input(createRoutineRequestSchema)
    .output(routineSchema),
  list: oc
    .route({ method: 'GET', path: '/routines', summary: 'List the signed-in user’s routines' })
    .input(z.strictObject({}))
    .output(routineListSchema),
  get: oc
    .route({ method: 'GET', path: '/routines/{id}', summary: 'Get a routine' })
    .input(routineIdRequestSchema)
    .output(routineSchema),
  update: oc
    .route({
      method: 'PATCH',
      path: '/routines/{id}',
      summary: "Save a routine's name and its ordered task and routine entries",
    })
    .input(updateRoutineRequestSchema)
    .output(routineSchema),
  delete: oc
    .route({ method: 'DELETE', path: '/routines/{id}', summary: 'Delete a routine' })
    .input(routineChangeRequestSchema)
    .output(z.strictObject({})),
};

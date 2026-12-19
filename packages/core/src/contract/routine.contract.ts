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
  archive: oc
    .route({ method: 'POST', path: '/routines/{id}/archive', summary: 'Archive a routine' })
    .input(routineChangeRequestSchema)
    .output(routineSchema),
  restore: oc
    .route({
      method: 'POST',
      path: '/routines/{id}/restore',
      summary: 'Restore an archived routine',
    })
    .input(routineChangeRequestSchema)
    .output(routineSchema),
  pauseRun: oc
    .route({
      method: 'POST',
      path: '/routines/{id}/run/pause',
      summary: 'Record that a routine run was paused',
    })
    .input(routineIdRequestSchema)
    .output(z.strictObject({})),
  resumeRun: oc
    .route({
      method: 'POST',
      path: '/routines/{id}/run/resume',
      summary: 'Record that a routine run was resumed',
    })
    .input(routineIdRequestSchema)
    .output(z.strictObject({})),
};

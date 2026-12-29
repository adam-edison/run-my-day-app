import { eventIterator, oc } from '@orpc/contract';
import { z } from 'zod';

import { changeSignalSchema, deviceCopySchema } from './device-sync.domain';

export const deviceSyncContract = {
  readCopy: oc
    .route({
      method: 'GET',
      path: '/device-sync/copy',
      summary: 'Read the tasks, routines, task views, settings, and runs that a device keeps',
    })
    .input(z.strictObject({}))
    .output(deviceCopySchema),
  watchChanges: oc
    .route({
      method: 'GET',
      path: '/device-sync/changes',
      summary: 'Stay connected to hear when another device changes something',
    })
    .input(z.strictObject({}))
    .output(eventIterator(changeSignalSchema)),
};

import { oc } from '@orpc/contract';
import { z } from 'zod';

import { runningDeviceSchema } from '../running-device/running-device.domain';

export const runningDeviceContract = {
  read: oc
    .route({
      method: 'GET',
      path: '/running-device',
      summary: 'Read which device runs your day, with its runs',
    })
    .input(z.strictObject({}))
    .output(z.strictObject({ runningDevice: runningDeviceSchema.nullable() })),
  save: oc
    .route({
      method: 'PUT',
      path: '/running-device',
      summary: 'Save the runs of a device, and join them with the runs of your other devices',
    })
    .input(runningDeviceSchema)
    .output(z.strictObject({})),
};

import type { RunningDeviceControllerInput } from './running-device.domain';

export class RunningDeviceController {
  readonly routes;

  constructor({ userTransactionMiddleware }: RunningDeviceControllerInput) {
    const { runningDevice } = userTransactionMiddleware.signedInApi;
    this.routes = {
      read: runningDevice.read.handler(async ({ context }) => {
        const { runningDeviceService } = context.scope.cradle;
        const [found = null] = await runningDeviceService.findRunningDevices();
        return { runningDevice: found };
      }),
      save: runningDevice.save.handler(async ({ context, input }) => {
        await context.scope.cradle.runningDeviceService.saveRunningDevice(input);
        return {};
      }),
    };
  }
}

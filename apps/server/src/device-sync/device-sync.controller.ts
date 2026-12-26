import { readClientId } from '../api/api.domain';
import type { DeviceSyncControllerInput } from './device-sync.domain';

export class DeviceSyncController {
  readonly routes;

  constructor(input: DeviceSyncControllerInput) {
    this.routes = this.createRoutes(input);
  }

  private createRoutes({
    signedInUserMiddleware,
    userTransactionMiddleware,
    changeNoticeClient,
  }: DeviceSyncControllerInput) {
    const { readCopy } = userTransactionMiddleware.signedInApi.deviceSync;
    const { watchChanges } = signedInUserMiddleware.signedInApi.deviceSync;
    return {
      readCopy: readCopy.handler(async ({ context }) => {
        const {
          taskService,
          routineService,
          taskViewService,
          dayAndTimeService,
          mediaButtonsService,
        } = context.scope.cradle;
        const tasks = await taskService.findTasks();
        const routines = await routineService.findRoutines();
        const taskViews = await taskViewService.findTaskViews();
        const history = await dayAndTimeService.findHistory();
        const mediaButtons = await mediaButtonsService.findMediaButtons();
        return { tasks, routines, taskViews, history, mediaButtons };
      }),
      watchChanges: watchChanges.handler(({ context }) =>
        changeNoticeClient.watch({
          userId: context.scope.cradle.signedInUser.id,
          clientId: readClientId(context.headers),
        })
      ),
    };
  }
}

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
        const { taskService, routineService, taskViewService } = context.scope.cradle;
        const { playlistService, trackPlayService, blockService } = context.scope.cradle;
        const { labelService, ownSoundService, dayAndTimeService } = context.scope.cradle;
        const { defaultSoundService, runningDeviceService } = context.scope.cradle;
        const { announcementSettingsService, activityLogService } = context.scope.cradle;
        const tasks = await taskService.findTasks();
        const routines = await routineService.findRoutines();
        const taskViews = await taskViewService.findTaskViews();
        const playlists = await playlistService.findPlaylists();
        const playedTracks = await trackPlayService.findPlayedTracks();
        const lastTaskRuns = await activityLogService.findLastTaskRuns();
        const blocks = await blockService.findBlocks();
        const labels = await labelService.findLabels();
        const ownSounds = await ownSoundService.findOwnSounds();
        const history = await dayAndTimeService.findHistory();
        const defaultSound = await defaultSoundService.findDefaultSound();
        const announcementSettings = await announcementSettingsService.findAnnouncementSettings();
        const [runningDevice = null] = await runningDeviceService.findRunningDevices();
        const items = { tasks, routines, taskViews, playlists, playedTracks, blocks, labels };
        const settings = { announcementSettings, defaultSound };
        return { ...items, ...settings, ownSounds, lastTaskRuns, history, runningDevice };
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

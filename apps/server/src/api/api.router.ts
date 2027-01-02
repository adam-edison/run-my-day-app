import { api, type ApiRouterInput } from './api.domain';

export class ApiRouter {
  readonly router;
  readonly csrfExemptPaths = ['health', 'taskImages.read'];

  constructor({
    healthController,
    signUpRulesController,
    taskController,
    taskCommentController,
    taskImageController,
    routineController,
    taskViewController,
    playlistController,
    blockController,
    trackPlayController,
    labelController,
    ownSoundController,
    activityLogController,
    runningDeviceController,
    dayAndTimeController,
    announcementSettingsController,
    defaultSoundController,
    deviceSyncController,
    calendarController,
  }: ApiRouterInput) {
    this.router = api.router({
      health: healthController.route,
      signUpRules: signUpRulesController.route,
      tasks: taskController.routes,
      taskComments: taskCommentController.routes,
      taskImages: taskImageController.routes,
      routines: routineController.routes,
      taskViews: taskViewController.routes,
      playlists: playlistController.routes,
      blocks: blockController.routes,
      trackPlays: trackPlayController.routes,
      labels: labelController.routes,
      ownSounds: ownSoundController.routes,
      activityLog: activityLogController.routes,
      runningDevice: runningDeviceController.routes,
      dayAndTime: dayAndTimeController.routes,
      announcementSettings: announcementSettingsController.routes,
      defaultSound: defaultSoundController.routes,
      deviceSync: deviceSyncController.routes,
      calendar: calendarController.routes,
    });
  }
}

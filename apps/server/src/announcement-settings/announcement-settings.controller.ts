import type { AnnouncementSettingsControllerInput } from './announcement-settings.domain';

export class AnnouncementSettingsController {
  readonly routes;

  constructor({ userTransactionMiddleware }: AnnouncementSettingsControllerInput) {
    const { announcementSettings } = userTransactionMiddleware.signedInApi;
    this.routes = {
      save: announcementSettings.save.handler(async ({ context, input }) => {
        const { appliedChangeService, announcementSettingsService } = context.scope.cradle;
        const { changeId, ...change } = input;
        await appliedChangeService.applyOnce({
          changeId,
          apply: () => announcementSettingsService.saveAnnouncementSettings(change),
          readApplied: () => Promise.resolve(),
        });
        return {};
      }),
    };
  }
}

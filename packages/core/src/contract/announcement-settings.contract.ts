import { oc } from '@orpc/contract';
import { z } from 'zod';

import { saveAnnouncementSettingsRequestSchema } from '../announcement/announcement-settings.domain';

export const announcementSettingsContract = {
  save: oc
    .route({
      method: 'PUT',
      path: '/settings/announcements',
      summary: 'Save whether free time is announced',
    })
    .input(saveAnnouncementSettingsRequestSchema)
    .output(z.strictObject({})),
};

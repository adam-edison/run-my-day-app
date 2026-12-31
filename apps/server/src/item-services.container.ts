import {
  addAnnouncementSettingsServices,
  type AnnouncementSettingsServices,
} from './announcement-settings/announcement-settings.container';
import type { AppContainer } from './app.container';
import { addBlockServices, type BlockServices } from './block/block.container';
import {
  addDefaultSoundServices,
  type DefaultSoundServices,
} from './default-sound/default-sound.container';
import { addLabelServices, type LabelServices } from './label/label.container';
import { addPlaylistServices } from './playlist/playlist.container';
import {
  addTaskCommentServices,
  type TaskCommentServices,
} from './task-comment/task-comment.container';
import { addTaskViewServices, type TaskViewServices } from './task-view/task-view.container';
import { addTrackPlayServices, type MusicServices } from './track-play/track-play.container';

export type ItemServices = TaskCommentServices &
  TaskViewServices &
  MusicServices &
  BlockServices &
  AnnouncementSettingsServices &
  DefaultSoundServices &
  LabelServices;

export function addItemServices(container: AppContainer): void {
  addTaskCommentServices(container);
  addTaskViewServices(container);
  addPlaylistServices(container);
  addTrackPlayServices(container);
  addBlockServices(container);
  addAnnouncementSettingsServices(container);
  addDefaultSoundServices(container);
  addLabelServices(container);
}

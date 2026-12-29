import type { AppContainer } from './app.container';
import { addBlockServices, type BlockServices } from './block/block.container';
import { addLabelServices, type LabelServices } from './label/label.container';
import { addPlaylistServices, type PlaylistServices } from './playlist/playlist.container';
import {
  addTaskCommentServices,
  type TaskCommentServices,
} from './task-comment/task-comment.container';
import { addTaskViewServices, type TaskViewServices } from './task-view/task-view.container';

export type ItemServices = TaskCommentServices &
  TaskViewServices &
  PlaylistServices &
  BlockServices &
  LabelServices;

export function addItemServices(container: AppContainer): void {
  addTaskCommentServices(container);
  addTaskViewServices(container);
  addPlaylistServices(container);
  addBlockServices(container);
  addLabelServices(container);
}

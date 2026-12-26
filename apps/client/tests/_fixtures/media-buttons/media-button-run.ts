import type { MediaButtonName, MediaButtons } from '@run-my-day/core/media-buttons';
import { act, screen, type userEvent } from '@testing-library/react-native';

import { MediaButtonsApiFake } from '../../_fakes/media-buttons/media-buttons-api.fake';
import { MediaSessionFake } from '../../_fakes/media-buttons/media-session.fake';
import { ScreenWakeLockFake } from '../../_fakes/screen-wake-lock/screen-wake-lock.fake';
import { createRoutineClients, toRoutine, toTask } from '../routine/routine-editor';
import { openTasks } from '../task/task-routes';

export async function openMediaRun(buttons: Partial<MediaButtons> = {}) {
  const mediaSession = new MediaSessionFake();
  const mediaButtonsApi = new MediaButtonsApiFake(buttons);
  const screenWakeLock = new ScreenWakeLockFake();
  const breakfast = toTask('breakfast', 'Breakfast', [5, 20]);
  const dishes = toTask('dishes', 'Dishes', [10]);
  const { clients } = createRoutineClients(
    [toRoutine('morning', 'Morning routine', [breakfast, dishes])],
    [breakfast, dishes],
    { mediaSession, mediaButtonsApi, screenWakeLock }
  );
  await openTasks(clients, '/routines/morning/run');
  await screen.findByRole('button', { name: 'Done' });
  return { clients, mediaSession, mediaButtonsApi, screenWakeLock };
}

export async function pressKey(
  mediaSession: MediaSessionFake,
  button: MediaButtonName
): Promise<void> {
  await act(async () => mediaSession.press(button));
}

export async function chooseAction(
  user: ReturnType<typeof userEvent.setup>,
  button: string,
  action: string
): Promise<void> {
  await user.press(await screen.findByRole('button', { name: new RegExp(`^${button}, `) }));
  await user.press(await screen.findByRole('menuitem', { name: action }));
}

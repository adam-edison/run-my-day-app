import type { StartSound } from '@run-my-day/core/task';
import { screen } from '@testing-library/react-native';

import type { AppClients } from '../../../src/app.domain';
import { AnnouncementPlayerFake } from '../../_fakes/announcement/announcement-player.fake';
import { SessionFake } from '../../_fakes/authentication/session.fake';
import { openSignedInScreens } from '../authentication/app-routes';
import { createRoutineClients, toRoutine, toTask } from '../routine/routine-editor';

export async function openSoundingRun(
  startSounds: StartSound[],
  fakes: Partial<Pick<AppClients, 'ownSoundApi' | 'stepTracks'>>
): Promise<AnnouncementPlayerFake> {
  const announcementPlayer = new AnnouncementPlayerFake();
  const plank = toTask('plank', 'Plank', [10]);
  const task = { ...plank, steps: plank.steps.map(step => ({ ...step, startSounds })) };
  const routine = { ...toRoutine('morning', 'Morning routine', [task]), announcesStart: false };
  const session = new SessionFake('signed-in');
  const runFakes = { announcementPlayer, session, ...fakes };
  const { clients } = createRoutineClients([routine], [task], runFakes);
  await openSignedInScreens(clients, '/routines/morning/run');
  await screen.findByRole('button', { name: 'Done' });
  return announcementPlayer;
}

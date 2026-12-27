import { SessionFake } from '../../_fakes/authentication/session.fake';
import { createAppClientsFake } from '../app-clients.fake';
import { openSignedInScreens } from '../authentication/app-routes';

export async function openMusicScreens(
  initialUrl: string,
  fakes: Parameters<typeof createAppClientsFake>[0] = {}
): Promise<void> {
  const clients = createAppClientsFake({ ...fakes, session: new SessionFake('signed-in') });
  await openSignedInScreens(clients, initialUrl);
}

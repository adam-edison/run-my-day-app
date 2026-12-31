import { screen, userEvent } from '@testing-library/react-native';

import type { PickedFile } from '../../../src/announcement/default-sound.domain';
import { AnnouncementPlayerFake } from '../../_fakes/announcement/announcement-player.fake';
import { SoundPickerFake } from '../../_fakes/announcement/sound-picker.fake';
import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { openSignedInScreens } from '../authentication/app-routes';
import { createDeviceAppClients } from '../device-data/device-app-clients';
import { openDeviceDatabase } from '../device-data/device-database';

export async function openDefaultSoundPage(files: (PickedFile | null)[] = []) {
  const server = new DeviceServerFake();
  const player = new AnnouncementPlayerFake();
  const clients = {
    ...createDeviceAppClients(await openDeviceDatabase(), server),
    announcementPlayer: player,
    soundPicker: new SoundPickerFake(files),
  };
  await openSignedInScreens(clients, '/settings/announcements');
  await screen.findByRole('radio', { name: 'Correct' });
  return { server, player, user: userEvent.setup() };
}

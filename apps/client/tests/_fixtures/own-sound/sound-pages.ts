import type { PlaylistTrack } from '@run-my-day/core/playlist';
import type { StartSound, Task, TaskStatus } from '@run-my-day/core/task';
import { act, screen, userEvent, within } from '@testing-library/react-native';

import type { PickedFile } from '../../../src/announcement/default-sound.domain';
import type { AppClients } from '../../../src/app.domain';
import { AnnouncementPlayerFake } from '../../_fakes/announcement/announcement-player.fake';
import { SoundPickerFake } from '../../_fakes/announcement/sound-picker.fake';
import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { openSignedInScreens } from '../authentication/app-routes';
import { createDeviceAppClients } from '../device-data/device-app-clients';
import { openDeviceDatabase } from '../device-data/device-database';
import { toOneStepTask } from '../task/one-step-task';

export const whistleId = '3d9f1a52-7c64-4e0b-9a1d-5b8e2f6c7a10';
export const bellId = '8b2e4c60-1f35-4d7a-b9c8-0a6d3e5f7b21';

export const stretchId = '4f7a9c21-6b3d-4e58-8a0f-1c2d3e4f5a6b';

export const firstItemId = '9a8b7c6d-5e4f-4a3b-9c2d-1e0f2a3b4c5d';

export const stretchAddress = `/tasks/${stretchId}`;

export const stepAddress = `/tasks/${stretchId}/steps/${stretchId}`;

export const soundsAddress = `/tasks/${stretchId}/steps/${stretchId}/sounds`;

const savedSounds = [
  { id: whistleId, createdAt: '2026-12-31T08:00:00.000Z', name: 'Whistle' },
  { id: bellId, createdAt: '2026-12-31T08:00:00.000Z', name: 'Boxing bell' },
];

interface SoundPageOptions {
  names?: string[];
  namesOnDevice?: string[];
  tasks?: Task[];
  files?: PickedFile[];
  clients?: Partial<AppClients>;
}

export async function openSoundPage(
  address: string,
  { names = [], namesOnDevice = [], tasks = [], files = [], clients = {} }: SoundPageOptions = {}
) {
  const ownSounds = savedSounds.filter(({ name }) => names.includes(name));
  const server = new DeviceServerFake({ ownSounds, tasks });
  const deviceClients = createDeviceAppClients(await openDeviceDatabase(), server);
  const { ownSoundApi } = deviceClients;

  for (const { id } of ownSounds.filter(({ name }) => namesOnDevice.includes(name))) {
    await ownSoundApi.saveSoundFile(id, { bytes: new ArrayBuffer(4), milliseconds: 800 });
  }

  const player = new AnnouncementPlayerFake();
  const soundPicker = new SoundPickerFake(files);
  const soundClients = { announcementPlayer: player, soundPicker };
  await openSignedInScreens({ ...deviceClients, ...soundClients, ...clients }, address);
  await waitForSaves();
  const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
  return { server, player, ownSoundApi, user };
}

export async function waitForSaves(): Promise<void> {
  await act(() => jest.advanceTimersByTimeAsync(3000));
}

export function toWorkout(startSounds?: StartSound[], status: TaskStatus = 'ready'): Task {
  const task = toOneStepTask(stretchId, 'Stretch', status);
  return { ...task, steps: task.steps.map(step => ({ ...step, startSounds })) };
}

export function toSongTrack(title: string): PlaylistTrack {
  return { fileName: `${title}.mp3`, title, artist: null, album: null, lengthInSeconds: 200 };
}

export function readRowNames(label: string): string[] {
  const handles = within(screen.getByLabelText(label)).getAllByLabelText(/^Move /);
  return handles.map(handle => String(handle.props['aria-label']).replace('Move ', ''));
}

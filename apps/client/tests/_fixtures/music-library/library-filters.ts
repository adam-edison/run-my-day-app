import type { CatalogTrack } from '@run-my-day/core/music-library';
import { userEvent, within } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { MusicCatalogFake } from '../../_fakes/music-library/music-catalog.fake';
import { createAppClientsFake } from '../app-clients.fake';
import { openTasks } from '../task/task-routes';
import { openFilters } from '../task-view/view-tools';

type User = ReturnType<typeof userEvent.setup>;

export async function openLibraryWith(tracks: CatalogTrack[]): Promise<User> {
  const musicCatalog = new MusicCatalogFake([], [], tracks);
  await openTasks(createAppClientsFake({ musicCatalog }), '/library');
  const user = userEvent.setup();
  await screen.findByRole('button', { name: 'More' });
  return user;
}

export async function addFilter(user: User, field: string): Promise<void> {
  await openFilters(user);
  await user.press(screen.getByRole('button', { name: 'Add filter' }));
  await user.press(screen.getByRole('button', { name: 'Field, Title' }));
  await user.press(await screen.findByRole('menuitem', { name: field }));
}

export async function chooseCondition(user: User, condition: string): Promise<void> {
  await user.press(screen.getByRole('button', { name: /^Condition/ }));
  await user.press(await screen.findByRole('menuitem', { name: condition }));
}

export async function openValues(user: User, field: string) {
  await user.press(screen.getByRole('button', { name: `Add ${field}` }));
  return within(screen.getByLabelText(field));
}

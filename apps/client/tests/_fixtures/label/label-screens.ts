import type { Label } from '@run-my-day/core/label';
import type { Task } from '@run-my-day/core/task';
import type { TaskView } from '@run-my-day/core/task-view';
import { act, screen, userEvent } from '@testing-library/react-native';

import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { openSignedInScreens } from '../authentication/app-routes';
import { createDeviceAppClients } from '../device-data/device-app-clients';
import { openDeviceDatabase } from '../device-data/device-database';

type User = ReturnType<typeof userEvent.setup>;

export async function openWithLabels(
  contents: { labels?: Label[]; tasks?: Task[]; taskViews?: TaskView[] },
  address: string
) {
  const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
  const server = new DeviceServerFake(contents);
  const database = await openDeviceDatabase();
  await openSignedInScreens(createDeviceAppClients(database, server), address);
  return { user, server, database };
}

export function readLabelRows(list: 'Tags' | 'Categories'): string[] {
  const labelled = screen.getAllByLabelText(list);
  const [shownList] = labelled.filter(element => element.props.role === 'list');
  const rows = shownList?.queryAll(element => element.props.role === 'listitem') ?? [];
  return rows.map(row => {
    const level = Number(row.props['aria-level'] ?? 1);
    return `${'> '.repeat(level - 1)}${String(row.props['aria-label'])}`;
  });
}

export async function chooseLabelAction(
  user: User,
  name: string,
  action: 'Edit' | 'Delete'
): Promise<void> {
  await user.press(screen.getByRole('button', { name: `More for ${name}` }));
  await user.press(await screen.findByRole('menuitem', { name: action }));
}

export async function sendChanges(): Promise<void> {
  await act(() => jest.advanceTimersByTimeAsync(2000));
}

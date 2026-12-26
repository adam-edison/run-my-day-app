import { act, screen, userEvent } from '@testing-library/react-native';

import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { openSignedInScreens } from '../../_fixtures/authentication/app-routes';
import { createDeviceAppClients } from '../../_fixtures/device-data/device-app-clients';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import { chooseInEditorMenu } from '../../_fixtures/form/editor-menu';
import {
  addToSteps,
  closeStep,
  openStep,
  readRowTitles,
  renameItem,
  selectRows,
  setLoops,
} from '../../_fixtures/task/step-list';
import { toStepOutline } from '../../_fixtures/task/step-outline';
import { toTabataTask } from '../../_fixtures/task/tabata-task';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('a step group over several visits to its task', () => {
  it('keeps Round open after the page of its step, and collapses it after leaving the task and after the app opens again', async () => {
    const id = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const server = new DeviceServerFake({ tasks: [{ ...toTabataTask(true), id }] });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), '/tasks');
    await user.press(await screen.findByRole('link', { name: 'Tabata' }));
    await user.press(await screen.findByRole('button', { name: 'Expand Round' }));

    await openStep(user, 'Work');
    await closeStep(user);

    expect(readRowTitles()).toEqual(['Round', 'Work', 'Rest', 'Set break']);

    await user.press(screen.getByRole('button', { name: 'Back to tasks' }));
    await user.press(await screen.findByRole('link', { name: 'Tabata' }));
    await user.press(await screen.findByRole('button', { name: 'Expand Round' }));
    await screen.unmount();
    await openSignedInScreens(createDeviceAppClients(database, server), `/tasks/${id}`);

    expect(await screen.findByRole('button', { name: 'Expand Round' })).toBeOnTheScreen();
    expect(readRowTitles()).toEqual(['Round', 'Set break']);
  });

  it('groups Work and Rest as Round with 8 loops, and shows the group collapsed after the app opens again', async () => {
    const id = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const server = new DeviceServerFake({ tasks: [{ ...toTabataTask(false), id }] });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), `/tasks/${id}`);
    await screen.findByText('Work');
    await chooseInEditorMenu(user, 'Select steps');
    await selectRows(user, ['Work', 'Rest']);
    await user.press(screen.getByRole('button', { name: 'Group selected steps' }));
    await user.press(screen.getByRole('button', { name: 'Done' }));

    await renameItem(user, 'Group 1', 'Round');
    await setLoops(user, 'Round', '8');
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.getByText('3 steps, 8 min 30 s')).toBeOnTheScreen();
    expect(toStepOutline(server.taskApi.tasks[0])).toEqual(['Round x 8: Work, Rest', 'Set break']);

    await screen.unmount();
    await openSignedInScreens(createDeviceAppClients(database, server), `/tasks/${id}`);
    await screen.findByLabelText('Loops: 8');

    expect(readRowTitles()).toEqual(['Round', 'Set break']);
    expect(screen.getByText('3 steps, 8 min 30 s')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Expand Round' }));

    expect(readRowTitles()).toEqual(['Round', 'Work', 'Rest', 'Set break']);
  });

  it('keeps the groups made with Group, Step group, and Paste open', async () => {
    const id = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const server = new DeviceServerFake({ tasks: [{ ...toTabataTask(true), id }] });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), `/tasks/${id}`);
    await screen.findByText('Round');
    await chooseInEditorMenu(user, 'Select steps');
    await selectRows(user, ['Set break']);
    await user.press(screen.getByRole('button', { name: 'Group selected steps' }));

    expect(screen.getByRole('button', { name: 'Collapse Group 1' })).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Done' }));
    await addToSteps(user, 'Step group', 'Later');

    expect(screen.getByRole('button', { name: 'Collapse Later' })).toBeOnTheScreen();

    await chooseInEditorMenu(user, 'Select steps');
    await selectRows(user, ['group Round']);
    await user.press(screen.getByRole('button', { name: 'Copy' }));
    await user.press(screen.getByRole('button', { name: 'Paste' }));
    await user.press(screen.getByRole('button', { name: 'Paste at the end' }));

    expect(screen.getAllByRole('button', { name: 'Collapse Round' })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: 'Expand Round' })).toHaveLength(1);
  });
});

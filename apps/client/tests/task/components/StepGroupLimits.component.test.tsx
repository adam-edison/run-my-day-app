import { act, screen, userEvent } from '@testing-library/react-native';

import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { openSignedInScreens } from '../../_fixtures/authentication/app-routes';
import { createDeviceAppClients } from '../../_fixtures/device-data/device-app-clients';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import { chooseInEditorMenu } from '../../_fixtures/form/editor-menu';
import { moveRow } from '../../_fixtures/form/move-row';
import { toRoutine, toTask } from '../../_fixtures/routine/routine-editor';
import {
  closeStep,
  openStep,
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

describe('refused changes of a step group', () => {
  it('refuses 0 loops, takes at most 3 digits, saves 999 loops, and refuses a step that makes the task longer than 24 hours', async () => {
    const id = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const server = new DeviceServerFake({ tasks: [{ ...toTabataTask(true), id }] });
    const clients = createDeviceAppClients(await openDeviceDatabase(), server);
    await openSignedInScreens(clients, `/tasks/${id}`);
    await openStep(user, 'Round');
    await user.press(await screen.findByRole('button', { name: 'Loops, 8' }));
    await user.press(screen.getByRole('button', { name: '0' }));
    await user.press(screen.getByRole('button', { name: 'OK' }));

    expect(screen.getByText('Group loops')).toBeOnTheScreen();
    expect(screen.getByRole('alert')).toHaveTextContent('Enter at least 1 loop.');

    await user.press(screen.getByRole('button', { name: 'Cancel' }));
    await user.press(screen.getByRole('button', { name: 'Loops, 8' }));
    for (const digit of ['1', '0', '0', '0']) {
      await user.press(screen.getByRole('button', { name: digit }));
    }

    expect(screen.getByLabelText('Loops')).toHaveDisplayValue('100');

    await user.press(screen.getByRole('button', { name: 'Cancel' }));
    await closeStep(user);
    await setLoops(user, 'Round', '999');
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(toStepOutline(server.taskApi.tasks[0])).toEqual([
      'Round x 999: Work, Rest',
      'Set break',
    ]);

    await user.press(screen.getByRole('button', { name: 'Expand Round' }));
    await openStep(user, 'Work');
    await user.press(await screen.findByRole('button', { name: /^Length, / }));
    for (const digit of ['2', '0', '0']) {
      await user.press(screen.getByRole('button', { name: digit }));
    }
    await user.press(screen.getByRole('button', { name: 'OK' }));
    await closeStep(user);
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(await screen.findByRole('alert')).toHaveTextContent('A group can be at most 24 hours.');
    expect(server.taskApi.tasks[0]?.steps.map(step => step.estimateSeconds)).toEqual([30, 30, 30]);
  });

  it('names the routine Day when 200 loops of Round would make it longer than 24 hours', async () => {
    const id = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const tabata = { ...toTabataTask(true), id };
    const sleep = toTask('8c7b6a59-4d3e-4f2a-9b1c-0d9e8f7a6b5c', 'Sleep', [23 * 60]);
    const day = toRoutine('4e5f6a7b-8c9d-4e0f-a1b2-c3d4e5f6a7b8', 'Day', [tabata, sleep]);
    const server = new DeviceServerFake({ tasks: [tabata, sleep], routines: [day] });
    const clients = createDeviceAppClients(await openDeviceDatabase(), server);
    await openSignedInScreens(clients, `/tasks/${id}`);

    await setLoops(user, 'Round', '200');
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Day would be longer than 24 hours. Shorten the task to save again.'
    );
    expect(toStepOutline(server.taskApi.tasks[0])).toEqual(['Round x 8: Work, Rest', 'Set break']);
  });

  it('moves the collapsed group with its hidden steps, shows a refused save of a hidden step, and deletes the group', async () => {
    const id = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const server = new DeviceServerFake({ tasks: [{ ...toTabataTask(true), id }] });
    const clients = createDeviceAppClients(await openDeviceDatabase(), server);
    await openSignedInScreens(clients, `/tasks/${id}`);
    await screen.findByText('Round');
    await moveRow('Round', 'moveDown');
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(toStepOutline(server.taskApi.tasks[0])).toEqual(['Set break', 'Round x 8: Work, Rest']);

    await user.press(screen.getByRole('button', { name: 'Expand Round' }));
    server.refuse('saveTask', 'stepTooLong');
    await renameItem(user, 'Work', 'Sprint');
    await user.press(screen.getByRole('button', { name: 'Collapse Round' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'A step can be at most 24 hours. Shorten the step to save again.'
    );

    server.accept('saveTask');
    await chooseInEditorMenu(user, 'Select steps');
    await selectRows(user, ['group Round']);
    await user.press(screen.getByRole('button', { name: 'Delete selected steps' }));
    await user.press(screen.getByRole('button', { name: 'Delete' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(toStepOutline(server.taskApi.tasks[0])).toEqual(['Set break']);
  });
});

import { act, screen, userEvent } from '@testing-library/react-native';

import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { openSignedInScreens } from '../../_fixtures/authentication/app-routes';
import { createDeviceAppClients } from '../../_fixtures/device-data/device-app-clients';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import { toGymTask } from '../../_fixtures/task/gym-task';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { readRowTitles } from '../../_fixtures/task/step-list';

const id = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('menu of a held task while the server does not answer', () => {
  it('moves a daily task on the device, and sends the date and the postpone change once the server answers', async () => {
    const task = {
      ...toOneStepTask(id, 'Vitamins', 'ready'),
      due: { date: '2026-12-16', time: null, isOptional: false },
      repeat: {
        type: 'dueDates' as const,
        ifMissed: 'oweAll' as const,
        rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
        ends: { type: 'never' as const },
      },
    };
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const server = new DeviceServerFake({ tasks: [task] });
    const moveToNextDate = jest.spyOn(server.taskApi, 'moveToNextDate');
    const saveTask = jest.spyOn(server.taskApi, 'saveTask');
    const clock = new ClockClientFake(new Date('2026-12-16T15:00:00.000Z'));
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server, clock), '/tasks');
    const row = await screen.findByRole('link', { name: 'Vitamins, Today' });

    server.fail('moveToNextDate');
    server.fail('saveTask');
    await user.longPress(row, { duration: 600 });
    await user.press(screen.getByRole('menuitem', { name: 'Next date' }));
    const moved = await screen.findByRole('link', { name: 'Vitamins, Tomorrow' });
    await user.longPress(moved, { duration: 600 });
    await user.press(screen.getByRole('menuitem', { name: 'Next week' }));
    expect(await screen.findByText('Due Wed, Dec 23.')).toBeOnTheScreen();
    expect(moveToNextDate).not.toHaveBeenCalled();

    server.accept('moveToNextDate');
    server.accept('saveTask');
    await act(() => jest.advanceTimersByTimeAsync(60_000));

    expect(moveToNextDate.mock.calls.map(([request]) => request)).toEqual([
      { id, dueDate: '2026-12-17', postponeChange: 1, changeId: expect.any(String) },
    ]);
    expect(saveTask.mock.calls.map(([request]) => request)).toEqual([
      {
        id,
        due: { date: '2026-12-23', time: null, isOptional: false },
        editEventId: null,
        changeId: expect.any(String),
      },
    ]);
  });

  it('archives a task and undoes it on the device, and sends both in order once the server answers', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const server = new DeviceServerFake({ tasks: [toOneStepTask(id, 'Vitamins', 'ready')] });
    const saveTask = jest.spyOn(server.taskApi, 'saveTask');
    const undoCompletion = jest.spyOn(server.taskApi, 'undoCompletion');
    const clock = new ClockClientFake(new Date('2026-12-16T15:00:00.000Z'));
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server, clock), '/tasks');
    const row = await screen.findByRole('link', { name: 'Vitamins' });

    server.fail('saveTask');
    await user.longPress(row, { duration: 600 });
    await user.press(screen.getByRole('menuitem', { name: 'Archive' }));
    await user.press(await screen.findByRole('button', { name: 'Undo' }));
    expect(await screen.findByRole('link', { name: 'Vitamins' })).toBeOnTheScreen();
    expect(undoCompletion).not.toHaveBeenCalled();

    server.accept('saveTask');
    await act(() => jest.advanceTimersByTimeAsync(60_000));

    const changeId = saveTask.mock.calls[0]?.[0].changeId;
    expect(changeId).toEqual(expect.any(String));
    expect(undoCompletion.mock.calls.map(([request]) => request)).toEqual([
      { id, completionId: changeId, changeId: expect.any(String) },
    ]);
    expect(screen.getByRole('link', { name: 'Vitamins' })).toBeOnTheScreen();
  });

  it('splits a step on the device, and sends the new steps once the server answers', async () => {
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const server = new DeviceServerFake({ tasks: [{ ...toGymTask('ready'), id }] });
    const saveTask = jest.spyOn(server.taskApi, 'saveTask');
    const clock = new ClockClientFake(new Date('2026-12-16T15:00:00.000Z'));
    const database = await openDeviceDatabase();
    await openSignedInScreens(
      createDeviceAppClients(database, server, clock),
      `/tasks/${id}/steps/${stepId}`
    );

    server.fail('saveTask');
    await user.press(await screen.findByRole('button', { name: 'Split' }));
    await user.press(screen.getByRole('button', { name: 'Split into 2 steps' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));
    expect(readRowTitles()).toEqual(['Pack gym bag 1', 'Pack gym bag 2', 'Put on shoes']);

    server.accept('saveTask');
    await act(() => jest.advanceTimersByTimeAsync(60_000));

    expect(saveTask.mock.calls[0]?.[0].stepChanges?.steps).toMatchObject({
      added: [{ title: 'Pack gym bag 2', estimateSeconds: 120 }],
      changed: [{ id: stepId, title: 'Pack gym bag 1', estimateSeconds: 180 }],
      deletedIds: [],
    });
  });
});

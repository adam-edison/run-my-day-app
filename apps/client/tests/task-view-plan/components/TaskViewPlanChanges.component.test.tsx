import { act, screen, userEvent } from '@testing-library/react-native';

import { DeviceDataFake } from '../../_fakes/device-data/device-data.fake';
import {
  cleaningId,
  createPlanClients,
  everyWeeks,
  planPath,
  toDueTask,
} from '../../_fixtures/task-view-plan/plan-page';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('a plan while its tasks and its view change', () => {
  it('follows a task and a name from another device, and keeps the chosen span', async () => {
    const user = userEvent.setup();
    const { clients, taskApi, taskViewApi } = createPlanClients([
      toDueTask(['Wash the windows', 45], '2026-12-30', everyWeeks(2, 'wednesday')),
    ]);
    const deviceData = new DeviceDataFake();
    await openTasks({ ...clients, deviceData }, planPath);
    await user.press(await screen.findByRole('radio', { name: 'Week' }));
    expect(screen.getByLabelText('Today 23')).toHaveTextContent('Today 23No tasks');

    await taskApi.createTask(
      {
        title: 'Take out the trash',
        status: 'ready',
        due: { date: '2026-12-23', time: null, isOptional: false },
      },
      new AbortController().signal
    );
    await taskViewApi.renameTaskView({ id: cleaningId, name: 'Housework' });
    await act(async () => deviceData.notify('copyReplaced'));

    expect(await screen.findByRole('link', { name: /^Take out the trash/ })).toBeOnTheScreen();
    expect(screen.getByText('Tasks › Housework')).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'Week' })).toBeChecked();
  });

  it('says that the view was deleted on another device', async () => {
    const { clients, taskViewApi } = createPlanClients([]);
    const deviceData = new DeviceDataFake();
    await openTasks({ ...clients, deviceData }, planPath);
    await screen.findByRole('radio', { name: 'Month' });

    await taskViewApi.deleteTaskView({ id: cleaningId });
    await act(async () => deviceData.notify('copyReplaced'));

    expect(await screen.findByText('This view was deleted on another device.')).toBeOnTheScreen();
    expect(screen.queryByRole('radio', { name: 'Month' })).toBeNull();
    expect(screen.getByRole('button', { name: /^Back/ })).toBeOnTheScreen();
  });

  it('says that a view could not be found', async () => {
    const { clients } = createPlanClients([], []);

    await openTasks(clients, planPath);

    expect(await screen.findByText('This view could not be found.')).toBeOnTheScreen();
  });

  it('says that the plan could not be loaded, and shows it after Try again', async () => {
    const user = userEvent.setup();
    const { clients, taskApi } = createPlanClients([
      toDueTask(['Dust the shelves', 10], '2026-12-23', everyWeeks(1, 'wednesday')),
    ]);
    jest.spyOn(taskApi, 'listTasks').mockRejectedValueOnce(new Error('The device copy is closed'));
    await openTasks(clients, planPath);
    expect(await screen.findByText('The plan could not be loaded.')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('link', { name: /^Dust the shelves/ })).toBeOnTheScreen();
  });
});

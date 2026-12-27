import { screen, userEvent } from '@testing-library/react-native';

import { chooseInEditorMenu } from '../../_fixtures/form/editor-menu';
import { createRoutineClients, toTask } from '../../_fixtures/routine/routine-editor';
import { openTasks } from '../../_fixtures/task/task-routes';

const pushUpsId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
const plankId = '8a2d3e4f-5c6b-4d7e-9f0a-1b2c3d4e5f60';

describe('changes to the loops of a step', () => {
  it('takes back a change of the loops with Undo, and makes it again with Redo', async () => {
    const task = toTask('workout', 'Workout', [5]);
    const steps = [{ ...task.steps[0]!, id: pushUpsId, title: 'Push-ups', loopCount: 12 }];
    const { clients, taskApi } = createRoutineClients([], [{ ...task, steps }]);
    await openTasks(clients, '/tasks/workout');
    const user = userEvent.setup();
    expect(await screen.findByText('1 step, 1 h')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Settings of Push-ups' }));
    await user.press(await screen.findByRole('button', { name: 'Loops, 12' }));
    await user.press(screen.getByRole('button', { name: '1' }));
    await user.press(screen.getByRole('button', { name: 'OK' }));
    await user.press(screen.getByRole('button', { name: /^Back/ }));

    expect(await screen.findByText('1 step, 5 min')).toBeOnTheScreen();
    expect(screen.queryByLabelText(/^Loops: /)).toBeNull();

    await user.press(screen.getByRole('button', { name: 'Undo' }));
    expect(screen.getByLabelText('Loops: 12')).toBeOnTheScreen();
    expect(screen.getByText('1 step, 1 h')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Redo' }));
    expect(screen.queryByLabelText(/^Loops: /)).toBeNull();
    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    expect(taskApi.tasks[0]?.steps.map(step => step.loopCount)).toEqual([1]);
  });

  it('keeps the loops of two copied steps when they are pasted at the end', async () => {
    const task = toTask('workout', 'Workout', [5, 1]);
    const steps = [
      { ...task.steps[0]!, id: pushUpsId, title: 'Push-ups', loopCount: 12 },
      { ...task.steps[1]!, id: plankId, title: 'Plank', loopCount: 2 },
    ];
    const { clients, taskApi } = createRoutineClients([], [{ ...task, steps }]);
    await openTasks(clients, '/tasks/workout');
    const user = userEvent.setup();
    expect(await screen.findByText('2 steps, 1 h 2 min')).toBeOnTheScreen();

    await chooseInEditorMenu(user, 'Select steps');
    await user.press(screen.getByRole('checkbox', { name: 'Select Push-ups' }));
    await user.press(screen.getByRole('checkbox', { name: 'Select Plank' }));
    await user.press(screen.getByRole('button', { name: 'Copy' }));
    await user.press(screen.getByRole('button', { name: 'Paste' }));
    await user.press(await screen.findByRole('button', { name: 'Paste at the end' }));
    await user.press(screen.getByRole('button', { name: 'Done' }));

    expect(await screen.findByText('4 steps, 2 h 4 min')).toBeOnTheScreen();
    expect(screen.getAllByLabelText('Loops: 12')).toHaveLength(2);
    expect(screen.getAllByLabelText('Loops: 2')).toHaveLength(2);
    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    expect(taskApi.tasks[0]?.steps.map(step => step.loopCount)).toEqual([12, 2, 12, 2]);
  });
});

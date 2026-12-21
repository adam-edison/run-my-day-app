import { userEvent, within } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('shaded repeat dates on the due date calendar', () => {
  it('shades the next Mondays of a weekly repeat, and stops at the number of times', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: { date: '2026-12-14', time: null, isOptional: false },
      repeat: null,
      title: 'Take out recycling',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Take out recycling',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'ready' as const,
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
    };
    await openTasks(createAppClientsFake({ taskApi: new TaskApiFake([task]) }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: 'Open the due date dialog' }));
    const dialog = screen.getByLabelText('Choose the due date');
    const calendar = within(dialog).getByLabelText('Calendar');
    const shadedName = /, comes due again$/;
    expect(within(calendar).queryAllByRole('button', { name: shadedName })).toEqual([]);
    await user.press(within(dialog).getByRole('button', { name: /^Repeat, / }));
    await user.press(screen.getByRole('radio', { name: 'Weekly on Monday' }));
    const weeklyNames = within(calendar)
      .getAllByRole('button', { name: shadedName })
      .map(day => day.props.accessibilityLabel);
    await user.press(within(dialog).getByRole('button', { name: /^Repeat ends, / }));
    await user.press(screen.getByRole('radio', { name: 'End by a repeat count' }));
    await user.type(within(dialog).getByLabelText('Number of times'), '2');
    const countedNames = within(calendar)
      .getAllByRole('button', { name: shadedName })
      .map(day => day.props.accessibilityLabel);

    expect(weeklyNames).toEqual([
      'December 21, 2026, comes due again',
      'December 28, 2026, comes due again',
      'January 4, 2027, comes due again',
    ]);
    expect(countedNames).toEqual(['December 21, 2026, comes due again']);
  });
});

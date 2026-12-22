import { act, userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';
import { AccessibilityInfo } from 'react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the next due date sliding in after a recurring task is completed', () => {
  it.each([
    { setting: 'off', isReduceMotionEnabled: false, distance: 16 },
    { setting: 'on', isReduceMotionEnabled: true, distance: 0 },
  ])(
    'starts the next due date $distance pixels to the right with reduce motion $setting',
    async ({ isReduceMotionEnabled, distance }) => {
      jest
        .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
        .mockResolvedValue(isReduceMotionEnabled);
      const task = {
        id: 'a',
        createdAt: '2026-12-10T10:00:00.000Z',
        lastCompletedAt: null,
        completionCount: 0,
        priority: 'none' as const,
        notes: '',
        status: 'ready' as const,
        due: { date: '2026-12-14', time: null, isOptional: false },
        repeat: {
          type: 'dueDates' as const,
          ifMissed: 'oweAll' as const,
          rule: { frequency: 'weekly' as const, interval: 1, days: ['monday' as const] },
          ends: { type: 'never' as const },
        },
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
      const taskApi = new TaskApiFake([task], '2026-12-13T15:00:00.000Z');
      await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

      await user.press(await screen.findByRole('button', { name: 'Status, Ready' }));
      await user.press(screen.getByRole('menuitem', { name: 'Done' }));
      await user.press(screen.getByRole('button', { name: 'Complete all steps' }));
      expect(await screen.findByRole('button', { name: 'Status, Done' })).toBeOnTheScreen();

      await act(() => jest.advanceTimersByTimeAsync(1000));

      expect(screen.getByText('Mon, Dec 21').parent).toHaveStyle({
        transform: [{ translateX: distance }],
      });
    }
  );
});

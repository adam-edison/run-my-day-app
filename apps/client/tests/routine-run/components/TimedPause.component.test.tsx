import { screen, userEvent } from '@testing-library/react-native';

import { RunLogServerFake } from '../../_fakes/routine-run/run-log-server.fake';
import {
  getCurrentStep,
  getTimeLeft,
  openAppAgain,
  openTimedRun,
  passSeconds,
  pauseFor,
  stopPausedRun,
  toRunTask,
} from '../../_fixtures/routine-run/timed-run';
import { toRoutine } from '../../_fixtures/routine/routine-editor';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-16T12:00:30.000Z') });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('a pause for a set time', () => {
  it('counts down to the resume, moves the end time later, and resumes by itself with the same time left', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const dishes = toRunTask('Dishes', [{ title: 'Dishes', estimateSeconds: 600 }]);
    const counters = toRunTask('Counters');
    const morning = toRoutine('morning', 'Morning routine', [dishes, counters]);
    await openTimedRun([morning], [dishes, counters]);
    await passSeconds(240);

    await pauseFor(user, '1000');

    expect(getCurrentStep().getByText('Paused, resumes in 10:00')).toBeOnTheScreen();
    expect(getTimeLeft()).toHaveTextContent(/^(6:00|5:59)$/);
    expect(screen.getByText('ends 07:15')).toBeOnTheScreen();

    await passSeconds(300);

    expect(getCurrentStep().getByText(/^Paused, resumes in (5:0[01]|4:59)$/)).toBeOnTheScreen();
    expect(getTimeLeft()).toHaveTextContent(/^(6:00|5:59)$/);
    expect(screen.getByText('ends 07:20')).toBeOnTheScreen();

    await passSeconds(300);

    expect(screen.getByRole('button', { name: 'Pause' })).toBeOnTheScreen();
    expect(getCurrentStep().queryByText(/^Paused/)).not.toBeOnTheScreen();
    expect(getTimeLeft()).toHaveTextContent(/^(6:00|5:59)$/);
  });

  it('replaces the length with a new one, resumes early, and stays paused without a length', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const dishes = toRunTask('Dishes', [{ title: 'Dishes', estimateSeconds: 600 }]);
    await openTimedRun([toRoutine('morning', 'Morning routine', [dishes])], [dishes]);
    await pauseFor(user, '13000');

    expect(getCurrentStep().getByText('Paused, resumes in 1:30:00')).toBeOnTheScreen();

    await pauseFor(user, '200');

    expect(getCurrentStep().getByText('Paused, resumes in 2:00')).toBeOnTheScreen();

    await passSeconds(120);

    expect(screen.getByRole('button', { name: 'Pause' })).toBeOnTheScreen();

    await pauseFor(user, '1000');
    await passSeconds(60);
    await user.press(screen.getByRole('button', { name: 'Resume' }));
    await passSeconds(60);

    expect(getTimeLeft()).toHaveTextContent(/^(9:00|8:5[89])$/);

    await user.press(screen.getByRole('button', { name: 'Pause' }));
    await passSeconds(1800);

    expect(getCurrentStep().getByText('Paused')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Resume' })).toBeOnTheScreen();
    expect(getTimeLeft()).toHaveTextContent(/^(9:00|8:5[89])$/);
  });

  it('ends behind the run bar', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const shower = toRunTask('Shower');
    await openTimedRun([toRoutine('morning', 'Morning routine', [shower])], [shower]);
    await pauseFor(user, '1000');
    await user.press(screen.getByRole('button', { name: 'Minimize routine' }));

    expect(await screen.findByRole('link', { name: /^Open the run of / })).toHaveTextContent(
      /Paused/
    );

    await passSeconds(660);

    expect(screen.getByRole('link', { name: /^Open the run of / })).toHaveTextContent(
      /(4:00|3:59)$/
    );

    await user.press(screen.getByRole('link', { name: /^Open the run of / }));

    expect(screen.getByRole('button', { name: 'Pause' })).toBeOnTheScreen();
  });

  it('goes on when the app opens again during the pause, and is over when the app opens after its end', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const shower = toRunTask('Shower');
    const { clients } = await openTimedRun(
      [toRoutine('morning', 'Morning routine', [shower])],
      [shower]
    );
    await pauseFor(user, '1000');
    await passSeconds(300);

    await openAppAgain(clients, '/routines/morning/run');

    expect(await screen.findByText(/^Paused, resumes in (5:0[01]|4:59)$/)).toBeOnTheScreen();

    await passSeconds(300);

    expect(screen.getByRole('button', { name: 'Pause' })).toBeOnTheScreen();

    await pauseFor(user, '1000');
    await screen.unmount();
    await passSeconds(1800);
    await openTasks(clients, '/routines/morning/run');

    expect(await screen.findByRole('button', { name: 'Pause' })).toBeOnTheScreen();
    expect(getTimeLeft()).toHaveTextContent(/^(5:00|4:59)$/);
  });

  it('ends with Done and with Stop, and records each pause with its length and each resume', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const dishes = toRunTask('Dishes');
    const counters = toRunTask('Counters');
    const runLog = new RunLogServerFake();
    await openTimedRun(
      [toRoutine('morning', 'Morning routine', [dishes, counters])],
      [dishes, counters],
      {
        recordRunStart: async () => undefined,
        recordRunEnd: async end => void runLog.ends.push(end),
      }
    );
    await pauseFor(user, '1000');
    await passSeconds(60);
    await user.press(screen.getByRole('button', { name: 'Done' }));

    expect(getCurrentStep().getByRole('heading', { name: 'Counters' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Pause' })).toBeOnTheScreen();
    expect(getTimeLeft()).toHaveTextContent('5:00');

    await passSeconds(120);

    expect(getTimeLeft()).toHaveTextContent(/^3:0[01]$/);

    await user.press(screen.getByRole('button', { name: 'Pause' }));
    await user.press(screen.getByRole('button', { name: 'Resume' }));
    await pauseFor(user, '13000');
    await stopPausedRun(user, 'Morning routine');
    await passSeconds(5400);

    expect(screen.getByText('Morning routine stopped')).toBeOnTheScreen();
    expect(runLog.ends).toMatchObject([
      {
        outcome: 'incomplete',
        pauseChanges: [
          { type: 'paused', taskId: 'Dishes', lengthSeconds: 600 },
          { type: 'resumed', taskId: 'Dishes' },
          { type: 'paused', taskId: 'Counters', lengthSeconds: null },
          { type: 'resumed', taskId: 'Counters' },
          { type: 'paused', taskId: 'Counters', lengthSeconds: 5400 },
        ],
      },
    ]);
  });
});

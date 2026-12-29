import { screen, within } from '@testing-library/react-native';
import { testRouter } from 'expo-router/testing-library';

import { CurrentTasksRoutineApiFake } from '../../_fakes/routine/current-tasks-routine-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { getMusicBar, openMusic } from '../../_fixtures/music-player/open-music';
import { stopPausedRun, toRunTask } from '../../_fixtures/routine-run/timed-run';
import { toRoutine } from '../../_fixtures/routine/routine-editor';

describe('music during a run', () => {
  it('goes on when a run starts, pauses with the run, and plays again when it resumes', async () => {
    const makeBed = toRunTask('Make bed');
    const taskApi = new TaskApiFake([makeBed]);
    const morning = toRoutine('morning', 'Morning routine', [makeBed]);
    const routineApi = new CurrentTasksRoutineApiFake([morning], taskApi);
    const { user, musicSound } = await openMusic('/library', {
      titles: ['Green Hour'],
      taskApi,
      routineApi,
    });
    await user.press(await screen.findByRole('button', { name: 'Play Green Hour' }));

    await testRouter.push('/routines/morning/run');
    await screen.findByLabelText('Current step');
    const commandsAfterStart = [...musicSound.commands];
    await user.press(screen.getByRole('button', { name: 'Pause' }));
    expect(getMusicBar().getByRole('button', { name: 'Play the music' })).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Resume' }));

    expect(getMusicBar().getByRole('button', { name: 'Pause the music' })).toBeOnTheScreen();
    expect(commandsAfterStart).toEqual([]);
    expect(musicSound.commands).toEqual(['pause', 'resume']);
  });

  it('stays paused when Bedtime paused it and is stopped, and the waiting Cleaning resumes', async () => {
    const sweep = toRunTask('Sweep floor');
    const brush = toRunTask('Brush teeth');
    const taskApi = new TaskApiFake([sweep, brush]);
    const cleaning = toRoutine('cleaning', 'Cleaning', [sweep]);
    const bedtime = toRoutine('bedtime', 'Bedtime', [brush]);
    const routineApi = new CurrentTasksRoutineApiFake([cleaning, bedtime], taskApi);
    const { user, musicSound } = await openMusic('/library', {
      titles: ['Green Hour'],
      taskApi,
      routineApi,
    });
    await user.press(await screen.findByRole('button', { name: 'Play Green Hour' }));
    await testRouter.push('/routines/cleaning/run');
    await screen.findByLabelText('Current step');
    await testRouter.push('/routines');
    await user.press(await screen.findByRole('button', { name: 'Start Bedtime' }));
    await screen.findByLabelText('Paused Cleaning');
    const commandsWithBothRuns = [...musicSound.commands];

    await user.press(screen.getByRole('button', { name: 'Pause' }));
    await user.press(screen.getByRole('button', { name: 'Stop' }));
    const question = within(screen.getByLabelText('Stop Bedtime?'));
    await user.press(question.getByRole('button', { name: 'Stop' }));
    await user.press(screen.getByRole('button', { name: 'Resume' }));

    expect(screen.getByRole('heading', { name: 'Cleaning' })).toBeOnTheScreen();
    expect(getMusicBar().getByRole('button', { name: 'Play the music' })).toBeOnTheScreen();
    expect(commandsWithBothRuns).toEqual([]);
    expect(musicSound.commands).toEqual(['pause']);
  });

  it('stays paused when the paused run is stopped', async () => {
    const makeBed = toRunTask('Make bed');
    const taskApi = new TaskApiFake([makeBed]);
    const morning = toRoutine('morning', 'Morning routine', [makeBed]);
    const routineApi = new CurrentTasksRoutineApiFake([morning], taskApi);
    const { user, musicSound } = await openMusic('/library', {
      titles: ['Green Hour'],
      taskApi,
      routineApi,
    });
    await user.press(await screen.findByRole('button', { name: 'Play Green Hour' }));
    await testRouter.push('/routines/morning/run');
    await screen.findByLabelText('Current step');

    await user.press(screen.getByRole('button', { name: 'Pause' }));
    await stopPausedRun(user, 'Morning routine');

    expect(getMusicBar().getByRole('button', { name: 'Play the music' })).toBeOnTheScreen();
    expect(musicSound.commands).toEqual(['pause']);
  });
});

import { toRoutine } from '../routine-editor/ready-routine-editor';
import { openRunAt, playUntil, startRoutine, toStepTask } from '../routine-run/background-run';
import { toTaskOf } from '../routine-run/run-by-hand';
import { toLoggedEvents } from './played-history';

export async function playEvening() {
  const workout = toTaskOf(
    'Workout',
    [
      { title: 'Squats', groupId: 'legs' },
      { title: 'Rest', groupId: 'legs' },
      { title: 'Stretch' },
    ],
    { groups: [{ id: 'legs', name: 'Legs', loopCount: 2, position: 0 }] }
  );
  const cleaning = toRoutine('Cleaning', [toStepTask('Counters', [['Wipe', 5]])]);
  const { actor, runLogApi } = await openRunAt('10:00', { Evening: [workout, cleaning] });
  await startRoutine(actor, 'Evening');
  await playUntil('10:04');
  actor.send({ type: 'stepSkipped' });
  await playUntil('10:10');
  actor.stop();
  const counters = cleaning.entries.flatMap(entry => ('task' in entry ? [entry.task] : []));
  return { events: toLoggedEvents(runLogApi), tasks: [workout, ...counters] };
}

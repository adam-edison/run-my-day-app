import { toLooplessStepSaves } from '../routine-run/run-plan.helpers';
import type { DoneStepSave } from '../routine-run/run-save.domain';
import type { BlockMoment, BlockPlay, PlannedEntry } from './block-plan.domain';
import { toRoutineEntryPlan } from './routine-entry.helpers';

export function listFirstSaves({ plan, progress }: BlockPlay, moment: BlockMoment): DoneStepSave[] {
  const saves = plan.entries.flatMap(entry => listEntrySaves(entry, progress.outTaskIds, moment));
  const stepIds = saves.map(({ request }) => request.stepId);
  return saves.filter(({ request }, index) => stepIds.indexOf(request.stepId) === index);
}

function listEntrySaves(
  entry: PlannedEntry,
  outTaskIds: string[],
  moment: BlockMoment
): DoneStepSave[] {
  if ('routine' in entry) {
    return toRoutineEntryPlan(entry, outTaskIds, moment).saves;
  }

  const tasks = moment.viewTasks.get(entry.viewKey) ?? [];
  const playing = tasks.filter(({ id }) => !outTaskIds.includes(id));
  return playing.flatMap(task => toLooplessStepSaves({ task }));
}

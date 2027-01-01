import type {
  BlockMoment,
  BlockPlay,
  BlockProgress,
  PassAhead,
} from '../block-run/block-plan.domain';
import { isFromView, toWorkSeconds } from '../block-run/block-room.helpers';
import { toPassAhead } from '../block-run/block-steps.helpers';
import type { RunStep } from '../routine-run/run-step.domain';
import { isStoppedByView } from '../routine-run/run-time.helpers';
import type {
  PlannedPass,
  PlannedRow,
  PlannedRowName,
  PlannedStep,
  PlannedWork,
} from './plan-view.domain';

export function toPlannedWork(
  { plan, progress }: BlockPlay,
  moment: BlockMoment,
  roomSeconds: number
): PlannedWork {
  const firstPass = toPassAhead({ plan, progress }, moment);
  const steps: PlannedStep[] = [];
  let stepsNotReached: PlannedStep[] = [];
  let pass = firstPass;
  let isWholePass = isPassStart(progress);
  let leftSeconds = roomSeconds;

  while (pass.steps.length > 0) {
    const planned = planPass(pass, leftSeconds);
    const isStuck = isWholePass && planned.leftSeconds === leftSeconds;
    steps.push(...planned.steps);
    stepsNotReached = planned.stepsNotReached;
    leftSeconds = planned.leftSeconds;

    if (!plan.isRepeating || leftSeconds === 0 || isStuck) {
      break;
    }

    pass = toPassAhead({ plan, progress: pass.progress }, pass.moment);
    isWholePass = true;
  }

  return { steps, passSteps: firstPass.steps.map(({ step }) => step), stepsNotReached };
}

export function toPlannedSeconds(steps: PlannedStep[]): number {
  return steps.reduce((total, { plannedSeconds }) => total + plannedSeconds, 0);
}

export function toPlannedRows(steps: PlannedStep[]): PlannedRow[] {
  const rows: PlannedRow[] = [];

  for (const { step, itemSeconds, plannedSeconds } of steps) {
    const [routine] = step.routines;
    const itemKey = routine?.key ?? step.entryKey;
    const row = rows.at(-1);

    if (row?.key.endsWith(` ${itemKey}`)) {
      row.plannedSeconds += plannedSeconds;
    } else {
      rows.push({
        key: `${rows.length} ${itemKey}`,
        ...toRowName(step),
        plannedSeconds,
        neededSeconds: itemSeconds,
      });
    }
  }

  return rows;
}

export function toRowsNotReached(
  steps: PlannedStep[],
  stepsNotReached: PlannedStep[]
): PlannedRow[] {
  const rows = toPlannedRows([...steps, ...stepsNotReached]);
  return rows.filter(
    ({ plannedSeconds, neededSeconds }) => plannedSeconds === 0 && neededSeconds > 0
  );
}

function toRowName({ routines, taskId, taskTitle }: RunStep): PlannedRowName {
  const [routine] = routines;
  return routine === undefined
    ? { title: taskTitle, routineId: null, taskId }
    : { title: routine.name, routineId: routine.routineId ?? null, taskId: null };
}

function isPassStart({ position, entryRun }: BlockProgress): boolean {
  return position === 0 && entryRun === null;
}

function planPass(pass: PassAhead, roomSeconds: number): PlannedPass {
  const { steps: startedSteps, leftSeconds } = toStartedSteps(pass, roomSeconds);
  const laterSteps = pass.steps.slice(startedSteps.length).filter(({ step }) => !isFromView(step));
  const missedSteps = laterSteps.map(({ step, openSteps }) => ({
    step,
    itemSeconds: toWorkSeconds(openSteps),
    plannedSeconds: 0,
    isFinished: false,
  }));
  const routineSeconds = toRoutineSeconds([...startedSteps, ...missedSteps]);
  return {
    steps: startedSteps.map(one => withRoutineSeconds(one, routineSeconds)),
    stepsNotReached: missedSteps.map(one => withRoutineSeconds(one, routineSeconds)),
    leftSeconds,
  };
}

function toStartedSteps(
  pass: PassAhead,
  roomSeconds: number
): Pick<PlannedPass, 'steps' | 'leftSeconds'> {
  const steps: PlannedStep[] = [];
  let leftSeconds = roomSeconds;

  for (const { step, openSteps } of pass.steps) {
    const neededSeconds = toWorkSeconds([step]);
    const isSameTask = steps.at(-1)?.step.entryKey === step.entryKey;

    if (leftSeconds === 0 && (neededSeconds > 0 || !isSameTask)) {
      break;
    }

    const plannedSeconds = Math.min(neededSeconds, leftSeconds);
    const isFinished = plannedSeconds === neededSeconds && !isStoppedByView(step);
    steps.push({ step, itemSeconds: toWorkSeconds(openSteps), plannedSeconds, isFinished });
    leftSeconds -= plannedSeconds;
  }

  return { steps, leftSeconds };
}

function withRoutineSeconds(
  planned: PlannedStep,
  routineSeconds: ReadonlyMap<string, number>
): PlannedStep {
  const [routine] = planned.step.routines;
  const itemSeconds = routineSeconds.get(routine?.key ?? '') ?? planned.itemSeconds;
  return { ...planned, itemSeconds };
}

function toRoutineSeconds(steps: PlannedStep[]): ReadonlyMap<string, number> {
  const seconds = new Map<string, number>();

  for (const { step, plannedSeconds } of steps) {
    const stepSeconds = isFromView(step) ? plannedSeconds : toWorkSeconds([step]);
    step.routines.slice(0, 1).forEach(({ key }) => {
      seconds.set(key, (seconds.get(key) ?? 0) + stepSeconds);
    });
  }

  return seconds;
}

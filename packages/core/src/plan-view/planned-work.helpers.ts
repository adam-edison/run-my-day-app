import type {
  BlockMoment,
  BlockPlay,
  BlockProgress,
  PassAhead,
} from '../block-run/block-plan.domain';
import { toWorkSeconds } from '../block-run/block-room.helpers';
import { toPassAhead } from '../block-run/block-steps.helpers';
import type { PlannedPass, PlannedRow, PlannedStep, PlannedWork } from './plan-view.domain';

export function toPlannedWork(
  { plan, progress }: BlockPlay,
  moment: BlockMoment,
  roomSeconds: number
): PlannedWork {
  const firstPass = toPassAhead({ plan, progress }, moment);
  const steps: PlannedStep[] = [];
  let pass = firstPass;
  let isWholePass = isPassStart(progress);
  let leftSeconds = roomSeconds;

  while (pass.steps.length > 0) {
    const planned = planPass(pass, leftSeconds);
    const isStuck = isWholePass && planned.leftSeconds === leftSeconds;
    steps.push(...planned.steps);
    leftSeconds = planned.leftSeconds;

    if (!plan.isRepeating || leftSeconds === 0 || isStuck) {
      break;
    }

    pass = toPassAhead({ plan, progress: pass.progress }, pass.moment);
    isWholePass = true;
  }

  return { steps, passSteps: firstPass.steps.map(({ step }) => step) };
}

export function toPlannedSeconds(steps: PlannedStep[]): number {
  return steps.reduce((total, { plannedSeconds }) => total + plannedSeconds, 0);
}

export function toPlannedRows(steps: PlannedStep[]): PlannedRow[] {
  const rows: PlannedRow[] = [];

  for (const { step, openSteps, plannedSeconds } of steps) {
    const [routine] = step.routines;
    const itemKey = routine?.key ?? step.entryKey;
    const row = rows.at(-1);

    if (row?.key.endsWith(` ${itemKey}`)) {
      row.plannedSeconds += plannedSeconds;
    } else {
      rows.push({
        key: `${rows.length} ${itemKey}`,
        title: routine?.name ?? step.taskTitle,
        plannedSeconds,
        neededSeconds: toWorkSeconds(openSteps),
      });
    }
  }

  return rows;
}

function isPassStart({ position, entryRun }: BlockProgress): boolean {
  return position === 0 && entryRun === null;
}

function planPass(pass: PassAhead, roomSeconds: number): PlannedPass {
  const steps: PlannedStep[] = [];
  let leftSeconds = roomSeconds;

  for (const { step, openSteps } of pass.steps) {
    const neededSeconds = toWorkSeconds([step]);
    const isSameTask = steps.at(-1)?.step.entryKey === step.entryKey;

    if (leftSeconds === 0 && (neededSeconds > 0 || !isSameTask)) {
      break;
    }

    const plannedSeconds = Math.min(neededSeconds, leftSeconds);
    const isFinished = plannedSeconds === neededSeconds;
    steps.push({ step, openSteps, plannedSeconds, isFinished });
    leftSeconds -= plannedSeconds;
  }

  return { steps, leftSeconds };
}

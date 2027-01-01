import { toItemsById } from '../change/item-changes.helpers';
import {
  withoutNewerEntryChanges,
  withoutNewerItemChanges,
  withoutNewerOrder,
} from '../change/superseded-item-changes.helpers';
import { hasStartSoundChanges, withStartSoundChanges } from '../task/start-sound.helpers';
import type { ChangedStep, StepChanges, StepItemChanges } from '../task/step-changes.domain';

export function toStepChangesLeft(refused: StepChanges, accepted: StepChanges): StepChanges {
  const groups = withoutNewerItemChanges(refused.groups, accepted.groups);
  const steps = toStepItemsLeft(refused.steps, accepted.steps);
  const hasAddedItems = groups.added.length + steps.added.length > 0;
  const order = withoutNewerOrder({ older: refused.order, newer: accepted.order, hasAddedItems });
  return { groups, steps, ...order };
}

function toStepItemsLeft(refused: StepItemChanges, accepted: StepItemChanges): StepItemChanges {
  const acceptedById = toItemsById(accepted.changed);
  const kept = refused.changed.map(step => {
    const newerStep = acceptedById.get(step.id);
    return withoutNewerSounds(step, newerStep);
  });
  const newerFields = accepted.changed.map(({ startSoundChanges: _sounds, ...step }) => step);
  const newer = { ...accepted, changed: newerFields };
  const left = withoutNewerItemChanges({ ...refused, changed: kept }, newer);
  const added = left.added.map(step => {
    const { startSoundChanges } = acceptedById.get(step.id) ?? {};
    return startSoundChanges === undefined ? step : withStartSoundChanges(step, startSoundChanges);
  });
  return { ...left, added };
}

function withoutNewerSounds(
  { startSoundChanges, ...step }: ChangedStep,
  accepted: ChangedStep | undefined
): ChangedStep {
  if (startSoundChanges === undefined) {
    return step;
  }

  const newer = accepted?.startSoundChanges;
  const left =
    newer === undefined ? startSoundChanges : withoutNewerEntryChanges(startSoundChanges, newer);
  return hasStartSoundChanges(left) ? { ...step, startSoundChanges: left } : step;
}

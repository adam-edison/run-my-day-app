import { toNextLoop, toRoundCounts } from './step-loops.helpers';
import { toGroupPath } from './step-tree.helpers';
import type { Step, StepGroup } from './task.domain';

export function listNextStep(openSteps: Step[], groups: StepGroup[]): Step[] {
  const places = openSteps.map(step => toNextPlace(step, groups));
  const together = places.filter(
    (place, index) => index === 0 || isSameGroup(place.outerId, places[0]?.outerId)
  );
  const outerRound = Math.min(...together.map(place => place.outerRound));
  const inOuterRound = together.filter(place => place.outerRound === outerRound);
  const lead = inOuterRound[0]?.step;
  const inRound = inOuterRound.filter(
    ({ step }) => step === lead || isSameGroup(step.groupId, lead?.groupId)
  );
  const round = Math.min(...inRound.map(place => place.round));
  const next = inRound.filter(place => place.round === round);
  return next.slice(0, 1).map(place => place.step);
}

function toNextPlace(step: Step, groups: StepGroup[]) {
  const counts = toRoundCounts(step.groupId, groups);
  const { outerRound, round } = toNextLoop(step, counts.roundCount);
  const outerId = toGroupPath(step.groupId, groups)[0]?.id;
  return counts.outerRoundCount === undefined
    ? { step, outerId, outerRound: round, round: 0 }
    : { step, outerId, outerRound, round };
}

function isSameGroup(id: string | null | undefined, other: string | null | undefined): boolean {
  return id != null && id === other;
}

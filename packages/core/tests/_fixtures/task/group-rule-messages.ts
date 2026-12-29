import { wholeTaskRequestSchema } from '../../../src/task/task-request.domain';

export function toGroupRuleMessages(
  groups: object[],
  stepGroupIds: string[],
  estimateSeconds = 60
) {
  const steps = stepGroupIds.map((groupId, index) => ({
    title: `Step ${index}`,
    estimateSeconds,
    loopCount: 1,
    waitForDone: false,
    groupId,
  }));
  const result = wholeTaskRequestSchema.safeParse({
    id: '4e5f6a7b-8c9d-4e0f-9a1b-5c6d7e8f9a0b',
    title: 'Push-up workout',
    groups,
    steps,
    due: null,
    repeat: null,
  });
  return result.success ? [] : result.error.issues.map(issue => issue.message);
}

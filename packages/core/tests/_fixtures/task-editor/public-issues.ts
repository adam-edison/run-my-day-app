import type { z } from 'zod';

export function toPublicIssues(issues: z.core.$ZodIssue[] = []) {
  const publicIssues = issues.map(({ message, path }) => ({ message, path }));
  return { issues: publicIssues };
}

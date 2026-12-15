import { z } from 'zod';

export const taskPrioritySchema = z.enum(['none', 'low', 'medium', 'high', 'urgent']);

export const taskPriorityLabels: Record<z.infer<typeof taskPrioritySchema>, string> = {
  none: 'No priority',
  low: 'P4 Low',
  medium: 'P3 Medium',
  high: 'P2 High',
  urgent: 'P1 Urgent',
};

export type TaskPriority = z.infer<typeof taskPrioritySchema>;

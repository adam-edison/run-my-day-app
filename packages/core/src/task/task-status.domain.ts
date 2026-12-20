import { z } from 'zod';

export const taskStatusSchema = z.enum([
  'inbox',
  'ready',
  'started',
  'done',
  'canceled',
  'archived',
]);

export const chosenTaskStatusSchema = taskStatusSchema.exclude(['done']);

export const stepStatusSchema = z.enum([
  'ready',
  'current',
  'background',
  'interrupted',
  'done',
  'skipped',
]);

export const taskStatusLabels: Record<z.infer<typeof taskStatusSchema>, string> = {
  inbox: 'Inbox',
  ready: 'Ready',
  started: 'Started',
  done: 'Done',
  canceled: 'Canceled',
  archived: 'Archived',
};

export const stepStatusLabels: Record<z.infer<typeof stepStatusSchema>, string> = {
  ready: 'Ready',
  current: 'Current',
  background: 'Background',
  interrupted: 'Interrupted',
  done: 'Done',
  skipped: 'Skipped',
};

export type TaskStatus = z.infer<typeof taskStatusSchema>;
export type ChosenTaskStatus = z.infer<typeof chosenTaskStatusSchema>;
export type StepStatus = z.infer<typeof stepStatusSchema>;

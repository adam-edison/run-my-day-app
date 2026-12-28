import { z } from 'zod';

import { changeIdShape } from '../change/change-id.domain';
import type { TaskStatus } from '../task/task.domain';
import { createRequiredTextSchemas } from '../task/required-text.domain';

const nameSchemas = createRequiredTextSchemas('name');

const labelIdSchema = z.uuid();

const labelIdsSchema = z.array(labelIdSchema);

const parentIdSchema = labelIdSchema.nullable();

export const maxTagLevels = 3;

export const labelKindSchema = z.enum(['category', 'tag']);

export const labelColorSchema = z.enum([
  'berryRed',
  'red',
  'orange',
  'yellow',
  'oliveGreen',
  'limeGreen',
  'green',
  'mintGreen',
  'teal',
  'skyBlue',
  'lightBlue',
  'blue',
  'grape',
  'violet',
  'lavender',
  'magenta',
  'salmon',
  'charcoal',
  'grey',
  'taupe',
]);

export const labelNameSchema = nameSchemas.request;

export const labelSchema = z.strictObject({
  id: labelIdSchema,
  kind: labelKindSchema,
  createdAt: z.iso.datetime(),
  name: nameSchemas.stored,
  color: labelColorSchema,
  parentId: parentIdSchema,
});

export const labelListSchema = z.array(labelSchema);

export const labelIdRequestSchema = z.strictObject({ id: labelIdSchema });

export const createLabelRequestSchema = z.strictObject({
  kind: labelKindSchema,
  name: labelNameSchema,
  color: labelColorSchema,
  parentId: parentIdSchema.default(null),
  operationId: labelIdSchema,
});

export const updateLabelRequestSchema = labelIdRequestSchema.extend({
  name: labelNameSchema.optional(),
  color: labelColorSchema.optional(),
  ...changeIdShape,
});

export const moveLabelRequestSchema = labelIdRequestSchema.extend({
  parentId: parentIdSchema,
  afterId: labelIdSchema.nullable(),
  ...changeIdShape,
});

export const deleteLabelRequestSchema = labelIdRequestSchema.extend(changeIdShape);

export const categoryIdSchema = labelIdSchema.nullable();

export const tagIdsSchema = labelIdsSchema;

export const tagChangesSchema = z.strictObject({
  addedIds: labelIdsSchema,
  removedIds: labelIdsSchema,
});

export type LabelKind = z.infer<typeof labelKindSchema>;

export type LabelColor = z.infer<typeof labelColorSchema>;

export type Label = z.infer<typeof labelSchema>;

export type CreateLabelRequest = z.infer<typeof createLabelRequestSchema>;

export type UpdateLabelRequest = z.infer<typeof updateLabelRequestSchema>;

export type MoveLabelRequest = z.infer<typeof moveLabelRequestSchema>;

export type DeleteLabelRequest = z.infer<typeof deleteLabelRequestSchema>;

export type LabelIdRequest = z.infer<typeof labelIdRequestSchema>;

export type TagChanges = z.infer<typeof tagChangesSchema>;

export interface TaskLabels {
  categoryId: string | null;
  tagIds: string[];
}

export interface SavedTaskLabels {
  categoryId?: string | null | undefined;
  tagIds?: string[] | undefined;
}

export interface LabelReplacement {
  id: string;
  newId: string | null;
}

export type LabelRefusal = 'nameTaken' | 'tooDeep' | 'insideItself' | 'notFound';

export type LabelRejection = LabelRefusal | 'invalidName';

export type SameNameRule = 'refuse' | 'join';

export interface LabelsAfterChange {
  labels: Label[];
  replacements: LabelReplacement[];
}

export type LabelChangeResult =
  ({ type: 'changed' } & LabelsAfterChange) | { type: 'refused'; refusal: LabelRefusal };

export type SaveLabelResult =
  { type: 'saved'; label: Label } | { type: 'rejected'; rejection: LabelRejection };

export type DeleteLabelResult =
  { type: 'deleted' } | { type: 'rejected'; rejection: LabelRejection };

export type NewLabel = Omit<CreateLabelRequest, 'operationId'>;

export interface LabelledTask extends TaskLabels {
  status: TaskStatus;
}

export interface LabelApiInterface {
  listLabels(signal: AbortSignal): Promise<Label[]>;
  listLabelledTasks(signal: AbortSignal): Promise<LabelledTask[]>;
  createLabel(input: NewLabel, signal: AbortSignal): Promise<SaveLabelResult>;
  updateLabel(request: UpdateLabelRequest, signal: AbortSignal): Promise<SaveLabelResult>;
  moveLabel(request: MoveLabelRequest, signal: AbortSignal): Promise<SaveLabelResult>;
  deleteLabel(request: DeleteLabelRequest, signal: AbortSignal): Promise<DeleteLabelResult>;
}

export interface LabelRow {
  label: Label;
  level: number;
  hasNested: boolean;
  isCollapsed: boolean;
}

export interface LabelDrop {
  id: string;
  index: number;
  level: number;
  intoId: string | null;
}

export interface LabelRowsInput {
  labels: Label[];
  kind: LabelKind;
  collapsedIds: readonly string[];
}

export interface FoundLabel {
  label: Label;
  path: string;
}

export interface FoundLabelsInput {
  labels: Label[];
  kind: LabelKind;
  search: string;
}

export interface TaskLabelNames {
  category: string | null;
  tags: string[];
}

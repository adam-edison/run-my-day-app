import type {
  CreateLabelRequest,
  DeleteLabelRequest,
  Label,
  LabelChangeResult,
  LabelReplacement,
  LabelsAfterChange,
  MoveLabelRequest,
  TagChanges,
  TaskLabels,
  UpdateLabelRequest,
} from '@run-my-day/core/label';

import type { ActivityLogRepositoryInterface } from '../activity-log/activity-log.domain';
import type { api } from '../api/api.domain';
import type { SignedInUser } from '../authentication/authentication.domain';
import type { ClockClientInterface } from '../clock/clock.domain';
import type { DatabaseTransaction } from '../database/database.domain';
import type { TaskViewRepositoryInterface } from '../task-view/task-view.domain';

export interface LabelsChange extends LabelsAfterChange {
  before: Label[];
}

export interface TaskLabelChanges {
  categoryId?: string | null | undefined;
  tagChanges?: TagChanges | undefined;
}

export interface LabelChangeToSave {
  id: string;
  before: Label[];
  result: LabelChangeResult;
}

export interface LabelRepositoryInterface {
  lockLabels(userId: string): Promise<Label[]>;
  findLabels(userId: string): Promise<Label[]>;
  findJoinedLabels(ids: string[], userId: string): Promise<LabelReplacement[]>;
  saveLabels(change: LabelsChange, userId: string): Promise<void>;
}

export interface LabelServiceInterface {
  createLabel(request: CreateLabelRequest): Promise<void>;
  findLabels(): Promise<Label[]>;
  updateLabel(request: UpdateLabelRequest): Promise<void>;
  moveLabel(request: MoveLabelRequest): Promise<void>;
  deleteLabel(request: DeleteLabelRequest): Promise<void>;
  findReplacements(ids: string[]): Promise<LabelReplacement[]>;
  toKnownLabels<Labels extends TaskLabels>(labels: Labels): Promise<Labels>;
  toKnownLabelChanges<Changes extends TaskLabelChanges>(changes: Changes): Promise<Changes>;
}

export interface LabelRepositoryInput {
  databaseTransaction: DatabaseTransaction;
}

export interface LabelServiceInput {
  signedInUser: SignedInUser;
  labelRepository: LabelRepositoryInterface;
  taskViewRepository: TaskViewRepositoryInterface;
  activityLogRepository: ActivityLogRepositoryInterface;
  clockClient: ClockClientInterface;
}

export interface LabelControllerInput {
  userTransactionMiddleware: { signedInApi: ReturnType<typeof api.use> };
}

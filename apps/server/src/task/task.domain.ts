import type {
  CreateTaskRequest,
  Due,
  MarkStepDoneRequest,
  NextDateRequest,
  Repeat,
  RestoreProgressRequest,
  SavedTask,
  StepDoneResult,
  StepGroup,
  StepUpdate,
  Task,
  TaskEdit,
  CompleteTaskRequest,
  InterruptStepRequest,
  SetStepReadyRequest,
  TaskIdRequest,
  TaskPriority,
  TaskStatus,
  UndoCompletionRequest,
  UpdateTaskRequest,
} from '@run-my-day/core/task';

import type {
  ActivityLogRepositoryInterface,
  GroupEditLogServiceInterface,
  StepEditLogServiceInterface,
  TaskEditLogServiceInterface,
} from '../activity-log/activity-log.domain';
import type { SignedInUser } from '../authentication/authentication.domain';
import type { ClockClientInterface } from '../clock/clock.domain';
import type { DatabaseTransaction } from '../database/database.domain';
import type { LabelServiceInterface } from '../label/label.domain';
import type { DayAndTimeRepositoryInterface } from '../day-and-time/day-and-time.domain';
import type { MusicSettingServiceInterface } from '../music-setting/music-setting.domain';
import type { TrackRepositoryInterface } from '../playlist/playlist.domain';
import type { RoutineServiceInterface } from '../routine/routine.domain';
import type { api } from '../api/api.domain';
import type {
  AppliedChangeRepositoryInterface,
  AppliedChangeServiceInterface,
} from '../applied-change/applied-change.domain';

export interface NewTask extends Pick<
  CreateTaskRequest,
  'title' | 'priority' | 'categoryId' | 'tagIds' | 'due' | 'repeat' | 'operationId'
> {
  status: TaskStatus;
  groups: StepGroup[];
  steps: StepUpdate[];
  userId: string;
}

export interface StepGroupsInput {
  taskId: string;
  groups: StepGroup[];
  userId: string;
}

export interface TaskTagsInput {
  taskId: string;
  tagIds: string[];
  userId: string;
}

export interface SavedStepGroup {
  requestedId: string;
  group: StepGroup;
}

export interface TaskSaveIssue {
  message: string;
  path: PropertyKey[];
}

export interface TaskCreation {
  task: Task;
  isNew: boolean;
}

export interface TaskUpdate extends TaskIdRequest {
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  categoryId?: string | null | undefined;
  tagIds?: string[] | undefined;
  notes: string;
  announcesResuming?: boolean | undefined;
  groups: StepGroup[];
  steps: StepUpdate[];
  due: Due | null;
  repeat: Repeat | null;
  removedRepeat?: Repeat | null;
  lastCompletedAt: string | null;
  completionCount: number;
  postponeCount?: number;
  statusBeforeDone?: TaskStatus | undefined;
}

export interface TaskRepositoryInterface {
  createTask(task: NewTask): Promise<TaskCreation>;
  findTasks(userId: string): Promise<Task[]>;
  findTasksByIds(ids: string[], userId: string): Promise<Task[]>;
  getTask(request: TaskIdRequest, userId: string): Promise<Task>;
  lockTask(request: TaskIdRequest, userId: string): Promise<Task>;
  findRemovedRepeats(request: TaskIdRequest, userId: string): Promise<Repeat[]>;
  updateTask(update: TaskUpdate, userId: string): Promise<Task>;
}

export interface TaskServiceInterface {
  createTask(request: CreateTaskRequest): Promise<Task>;
  findTasks(): Promise<Task[]>;
  getTask(request: TaskIdRequest): Promise<Task>;
  updateTask(request: UpdateTaskRequest): Promise<SavedTask>;
}

export interface TaskRecurrenceServiceInterface {
  restartIfRecurring(completed: Task, occurredAt: string, runId?: string): Promise<Task>;
  toCurrentTasks(tasks: Task[]): Promise<Task[]>;
  toCurrentTask(task: Task): Promise<Task>;
}

export interface TaskRecurrenceServiceInput {
  signedInUser: SignedInUser;
  taskRepository: TaskRepositoryInterface;
  activityLogRepository: ActivityLogRepositoryInterface;
  dayAndTimeRepository: DayAndTimeRepositoryInterface;
  clockClient: ClockClientInterface;
}

export interface StepSave extends Pick<SetStepReadyRequest, 'changeId' | 'runId'> {
  result: StepDoneResult;
}

export interface TaskProgressServiceInterface {
  markStepDone(request: MarkStepDoneRequest): Promise<Task>;
  setStepReady(request: SetStepReadyRequest): Promise<Task>;
  interruptStep(request: InterruptStepRequest): Promise<Task>;
  completeTask(request: CompleteTaskRequest): Promise<Task>;
  moveToNextDate(request: NextDateRequest): Promise<Task>;
  restoreProgress(request: RestoreProgressRequest): Promise<Task>;
}

export interface CompletionUndoServiceInterface {
  undoCompletion(request: UndoCompletionRequest): Promise<Task>;
}

export interface TaskProgressServiceInput {
  signedInUser: SignedInUser;
  taskRepository: TaskRepositoryInterface;
  activityLogRepository: ActivityLogRepositoryInterface;
  appliedChangeService: AppliedChangeServiceInterface;
  taskRecurrenceService: TaskRecurrenceServiceInterface;
  clockClient: ClockClientInterface;
}

export interface CompletionUndoServiceInput {
  signedInUser: SignedInUser;
  taskRepository: TaskRepositoryInterface;
  activityLogRepository: ActivityLogRepositoryInterface;
  appliedChangeRepository: AppliedChangeRepositoryInterface;
  taskRecurrenceService: TaskRecurrenceServiceInterface;
  clockClient: ClockClientInterface;
}

export interface StepGroupRepositoryInput {
  databaseTransaction: DatabaseTransaction;
}

export interface StepGroupRepositoryInterface {
  insertGroups(input: StepGroupsInput): Promise<SavedStepGroup[]>;
  deleteGroups(taskId: string, userId: string): Promise<void>;
  findGroups(taskIds: string[], userId: string): Promise<Map<string, StepGroup[]>>;
}

export interface TaskTagRepositoryInput {
  databaseTransaction: DatabaseTransaction;
}

export interface TaskTagRepositoryInterface {
  saveTagIds(input: TaskTagsInput): Promise<string[]>;
  findTagIds(taskIds: string[], userId: string): Promise<Map<string, string[]>>;
}

export interface TaskRepositoryInput {
  databaseTransaction: DatabaseTransaction;
  stepGroupRepository: StepGroupRepositoryInterface;
  taskTagRepository: TaskTagRepositoryInterface;
  trackRepository: TrackRepositoryInterface;
}

export interface TaskServiceInput {
  signedInUser: SignedInUser;
  taskRepository: TaskRepositoryInterface;
  activityLogRepository: ActivityLogRepositoryInterface;
  appliedChangeService: AppliedChangeServiceInterface;
  stepEditLogService: StepEditLogServiceInterface;
  groupEditLogService: GroupEditLogServiceInterface;
  taskEditLogService: TaskEditLogServiceInterface;
  taskRecurrenceService: TaskRecurrenceServiceInterface;
  clockClient: ClockClientInterface;
  taskEditRefusalService: TaskEditRefusalServiceInterface;
  labelService: LabelServiceInterface;
  musicSettingService: MusicSettingServiceInterface;
  dayAndTimeRepository: DayAndTimeRepositoryInterface;
}

export interface TaskEditRefusalServiceInterface {
  refuseEdit(before: Task, edit: TaskEdit): Promise<void>;
}

export interface TaskEditRefusalServiceInput {
  routineService: RoutineServiceInterface;
}

export interface TaskControllerInput {
  userTransactionMiddleware: { signedInApi: ReturnType<typeof api.use> };
}

export interface TaskChangeServices {
  appliedChangeService: AppliedChangeServiceInterface;
  taskService: TaskServiceInterface;
}

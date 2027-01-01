import {
  toStatusChangedEvents,
  toTaskAddedEvent,
  toTaskSavedEvents,
} from '@run-my-day/core/activity-log';
import {
  type CreateTaskRequest,
  defaultStepEstimateSeconds,
  defaultStepLoopCount,
  defaultStepRunsInBackground,
  defaultStepWaitForDone,
  freshProgress,
  isTaskChange,
  parseWholeTaskRequest,
  type SavedTask,
  type Task,
  type TaskEditRefusal,
  type TaskIdRequest,
  toRepeatBeforeEdit,
  toTaskProgress,
  toTaskUpdate,
  type UpdateTaskRequest,
} from '@run-my-day/core/task';

import type {
  ActivityLogRepositoryInterface,
  GroupEditLogServiceInterface,
  StepEditLogServiceInterface,
  TaskEditLogServiceInterface,
} from '../activity-log/activity-log.domain';
import type {
  AppliedChangeServiceInterface,
  AppliedTaskChange,
} from '../applied-change/applied-change.domain';
import type { DayAndTimeRepositoryInterface } from '../day-and-time/day-and-time.domain';
import type { LabelServiceInterface } from '../label/label.domain';
import type { OwnSoundServiceInterface } from '../own-sound/own-sound.domain';
import type { ClockClientInterface } from '../clock/clock.domain';
import type { MusicSettingServiceInterface } from '../music-setting/music-setting.domain';
import type {
  TaskEditRefusalServiceInterface,
  TaskRepositoryInterface,
  TaskServiceInput,
  TaskServiceInterface,
} from './task.domain';
import type { TaskRecurrenceServiceInterface } from './task-recurrence.domain';
import {
  DoneStepChangedError,
  EndCountBelowCompletionsError,
  InvalidTaskSaveError,
  TaskLockedError,
} from './task.error';

export class TaskService implements TaskServiceInterface {
  private readonly taskRepository: TaskRepositoryInterface;
  private readonly activityLogRepository: ActivityLogRepositoryInterface;
  private readonly appliedChangeService: AppliedChangeServiceInterface;
  private readonly stepEditLogService: StepEditLogServiceInterface;
  private readonly groupEditLogService: GroupEditLogServiceInterface;
  private readonly taskEditLogService: TaskEditLogServiceInterface;
  private readonly taskRecurrenceService: TaskRecurrenceServiceInterface;
  private readonly clockClient: ClockClientInterface;
  private readonly taskEditRefusalService: TaskEditRefusalServiceInterface;
  private readonly labelService: LabelServiceInterface;
  private readonly ownSoundService: OwnSoundServiceInterface;
  private readonly musicSettingService: MusicSettingServiceInterface;
  private readonly dayAndTimeRepository: DayAndTimeRepositoryInterface;
  private readonly userId: string;

  constructor({
    signedInUser,
    taskRepository,
    activityLogRepository,
    appliedChangeService,
    stepEditLogService,
    groupEditLogService,
    taskEditLogService,
    taskRecurrenceService,
    clockClient,
    taskEditRefusalService,
    labelService,
    ownSoundService,
    musicSettingService,
    dayAndTimeRepository,
  }: TaskServiceInput) {
    this.userId = signedInUser.id;
    this.taskRepository = taskRepository;
    this.activityLogRepository = activityLogRepository;
    this.appliedChangeService = appliedChangeService;
    this.stepEditLogService = stepEditLogService;
    this.groupEditLogService = groupEditLogService;
    this.taskEditLogService = taskEditLogService;
    this.taskRecurrenceService = taskRecurrenceService;
    this.clockClient = clockClient;
    this.taskEditRefusalService = taskEditRefusalService;
    this.labelService = labelService;
    this.ownSoundService = ownSoundService;
    this.musicSettingService = musicSettingService;
    this.dayAndTimeRepository = dayAndTimeRepository;
  }

  async createTask(request: CreateTaskRequest): Promise<Task> {
    const { stepId, ...sentFields } = request;
    const fields = await this.labelService.toKnownLabels(sentFields);
    const steps = [
      {
        id: stepId,
        title: request.title,
        estimateSeconds: defaultStepEstimateSeconds,
        loopCount: defaultStepLoopCount,
        waitForDone: defaultStepWaitForDone,
        runsInBackground: defaultStepRunsInBackground,
        ...freshProgress,
      },
    ];
    const { task, isNew } = await this.taskRepository.createTask({
      ...fields,
      groups: [],
      steps,
      userId: this.userId,
    });

    if (!isNew) {
      return task;
    }

    const occurredAt = this.readTime();
    const labels = await this.labelService.findLabels();
    const event = toTaskAddedEvent(task, occurredAt, labels);
    await this.activityLogRepository.addEvents([event], this.userId);
    return task;
  }

  async findTasks(): Promise<Task[]> {
    const tasks = await this.taskRepository.findTasks(this.userId);
    return this.taskRecurrenceService.toCurrentTasks(tasks);
  }

  async getTask(request: TaskIdRequest): Promise<Task> {
    const task = await this.taskRepository.getTask(request, this.userId);
    return this.taskRecurrenceService.toCurrentTask(task);
  }

  async updateTask(sentRequest: UpdateTaskRequest): Promise<SavedTask> {
    const request = await this.labelService.toKnownLabelChanges(sentRequest);
    const saved = await this.taskRepository.lockTask({ id: request.id }, this.userId);
    const before = await this.taskRecurrenceService.toCurrentTask(saved);
    const parsed = parseWholeTaskRequest(before, request);

    if (!parsed.success) {
      throw new InvalidTaskSaveError(parsed.error.issues);
    }

    const removedRepeats = request.undoRepeatRemoval
      ? await this.taskRepository.findRemovedRepeats({ id: request.id }, this.userId)
      : [];
    const previousRepeat = toRepeatBeforeEdit(before.repeat, removedRepeats);
    const history = await this.dayAndTimeRepository.findHistory(this.userId);
    const occurredAt = this.readTime();
    const moment = { previousRepeat, history, now: occurredAt };
    const result = toTaskUpdate(before, parsed.data, moment);

    if (result.type === 'refused') {
      throw toEditRefusalError(result.refusal);
    }

    this.taskEditRefusalService.refuseEdit(before, result.edit);
    await this.musicSettingService.refuseUnknownPlaylists(result.update.steps);

    const steps = await this.ownSoundService.toStepsWithKnownSounds(result.update.steps);
    const update = { ...result.update, steps };
    const task = await this.taskRepository.updateTask(update, this.userId);
    const labels = await this.labelService.findLabels();
    const edits = toTaskSavedEvents({ before, after: task, labels, occurredAt });
    const editRecord = { taskId: request.id, editEventId: request.editEventId, edits, occurredAt };
    const editEventIds = await this.taskEditLogService.recordTaskEdits(editRecord);
    const [taskEditEventId = null] = editEventIds;
    const visitId = request.editEventId ?? taskEditEventId;
    const ownSounds = await this.ownSoundService.findOwnSounds();
    const stepEdit = { before, after: task, ownSounds, editEventId: visitId, occurredAt };
    await this.stepEditLogService.recordStepEdits(stepEdit);
    const groupEdit = { before, after: task, editEventId: visitId, occurredAt };
    await this.groupEditLogService.recordGroupEdits(groupEdit);
    const events = toStatusChangedEvents(before, task, occurredAt);
    const counted = { ...before, postponeCount: result.postponeCount };
    const progress = { before: counted, after: task, events, isExtra: request.isExtra };
    const restarted = await this.taskRecurrenceService.recordProgress(progress, occurredAt);
    await this.recordQuickChange(request, { before, after: restarted, occurredAt });
    return { task: restarted, editEventId: taskEditEventId };
  }

  private async recordQuickChange(
    { changeId, editEventId }: UpdateTaskRequest,
    { before, after, occurredAt }: AppliedTaskChange
  ): Promise<void> {
    const progress = { before: toTaskProgress(before), after: toTaskProgress(after) };

    if (editEventId === null && isTaskChange(progress)) {
      await this.appliedChangeService.recordTaskChange(changeId, { before, after, occurredAt });
    }
  }

  private readTime(): string {
    return this.clockClient.now().toISOString();
  }
}

function toEditRefusalError(refusal: TaskEditRefusal): Error {
  if (refusal === 'taskLocked') {
    return new TaskLockedError();
  }

  return refusal === 'doneStepLocked'
    ? new DoneStepChangedError()
    : new EndCountBelowCompletionsError();
}

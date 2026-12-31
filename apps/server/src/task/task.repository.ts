import {
  type Repeat,
  repeatSchema,
  type Step,
  type StepUpdate,
  type Task,
  type TaskIdRequest,
} from '@run-my-day/core/task';
import { and, eq, isNotNull, type SQL } from 'drizzle-orm';

import type { DatabaseTransaction } from '../database/database.domain';
import { toMusicColumns } from '../music-setting/music-setting.schema';
import type { TrackRepositoryInterface } from '../playlist/playlist.domain';
import { track, trackColumns } from '../playlist/track.schema';
import type {
  NewTask,
  SavedStepGroup,
  TaskRepositoryInput,
  TaskCreation,
  StepGroupRepositoryInterface,
  TaskRepositoryInterface,
  TaskTagRepositoryInterface,
  TaskUpdate,
} from './task.domain';
import { TaskNotFoundError } from './task.error';
import { step } from './step.schema';
import { ownedOperation, ownedStepsOf, ownedTask, ownedTasks } from './task-ownership.schema';
import { task } from './task.schema';
import { stepColumns, taskColumns, toDueColumns } from './task-columns.schema';
import { toStep, toTask } from './task-rows.schema';

export class TaskRepository implements TaskRepositoryInterface {
  private readonly transaction: DatabaseTransaction;
  private readonly stepGroups: StepGroupRepositoryInterface;
  private readonly taskTags: TaskTagRepositoryInterface;
  private readonly trackRepository: TrackRepositoryInterface;

  constructor({
    databaseTransaction,
    stepGroupRepository,
    taskTagRepository,
    trackRepository,
  }: TaskRepositoryInput) {
    this.trackRepository = trackRepository;
    this.transaction = databaseTransaction;
    this.stepGroups = stepGroupRepository;
    this.taskTags = taskTagRepository;
  }

  async createTask(newTask: NewTask): Promise<TaskCreation> {
    const { groups, steps, userId, operationId, tagIds } = newTask;
    const rows = await this.insertTask(newTask, operationId);
    const [row] = rows.length > 0 ? rows : await this.insertTask(newTask, undefined);

    if (row === undefined) {
      const firstTask = await this.findOperationTask(operationId, userId);
      return { task: firstTask, isNew: false };
    }

    const savedGroups = await this.stepGroups.insertGroups({ taskId: row.id, groups, userId });
    const groupedSteps = toStepsOfSavedGroups(steps, savedGroups);
    const savedSteps = await this.insertSteps(row.id, groupedSteps, userId);
    const newGroups = savedGroups.map(({ group }) => group);
    const savedTagIds = await this.taskTags.saveTagIds({ taskId: row.id, tagIds, userId });
    const parts = { groups: newGroups, steps: savedSteps, tagIds: savedTagIds };
    return { task: toTask(row, parts), isNew: true };
  }

  findTasks(userId: string): Promise<Task[]> {
    const ownedByUser = eq(task.userId, userId);
    return this.findTasksWithSteps(ownedByUser, userId);
  }

  findTasksByIds(ids: string[], userId: string): Promise<Task[]> {
    const matchesTasks = ownedTasks(ids, userId);
    return this.findTasksWithSteps(matchesTasks, userId);
  }

  async getTask({ id }: TaskIdRequest, userId: string): Promise<Task> {
    const matchesTask = ownedTask(id, userId);
    const [found] = await this.findTasksWithSteps(matchesTask, userId);

    if (found === undefined) {
      throw new TaskNotFoundError();
    }

    return found;
  }

  async lockTask({ id }: TaskIdRequest, userId: string): Promise<Task> {
    const matchesTask = ownedTask(id, userId);
    const select = this.transaction.select({ id: task.id }).from(task).where(matchesTask);
    await select.for('no key update');
    return this.getTask({ id }, userId);
  }

  async findRemovedRepeats({ id }: TaskIdRequest, userId: string): Promise<Repeat[]> {
    const matchesTask = ownedTask(id, userId);
    const hasRemovedRepeat = isNotNull(task.removedRepeat);
    const isRemoved = and(matchesTask, hasRemovedRepeat);
    const columns = { removedRepeat: task.removedRepeat };
    const rows = await this.transaction.select(columns).from(task).where(isRemoved);
    return rows.map(row => repeatSchema.parse(row.removedRepeat));
  }

  async updateTask(update: TaskUpdate, userId: string): Promise<Task> {
    const { id, groups, steps, due, lastCompletedAt, statusBeforeDone = null } = update;
    const { title, status, priority, categoryId, notes, repeat, removedRepeat } = update;
    const { announcesResuming, extraCompletions, completionCount, postponeCount } = update;
    const matchesTask = ownedTask(id, userId);
    const completedAt = lastCompletedAt === null ? null : new Date(lastCompletedAt);
    const counts = { completionCount, postponeCount };
    const settings = { title, notes, announcesResuming, extraCompletions };
    const fields = { ...settings, status, priority, categoryId, repeat, removedRepeat, ...counts };
    const [row] = await this.transaction
      .update(task)
      .set({ ...fields, ...toDueColumns(due), lastCompletedAt: completedAt, statusBeforeDone })
      .where(matchesTask)
      .returning(taskColumns);

    if (row === undefined) {
      throw new TaskNotFoundError();
    }

    const belongsToTask = ownedStepsOf(id, userId);
    await this.transaction.delete(step).where(belongsToTask);
    await this.stepGroups.deleteGroups(id, userId);
    const savedGroups = await this.stepGroups.insertGroups({ taskId: id, groups, userId });
    const groupedSteps = toStepsOfSavedGroups(steps, savedGroups);
    const savedSteps = await this.insertSteps(id, groupedSteps, userId);
    const newGroups = savedGroups.map(({ group }) => group);
    const tagIds = await this.saveTagIds(update, userId);
    return toTask(row, { groups: newGroups, steps: savedSteps, tagIds });
  }

  private async saveTagIds({ id, tagIds }: TaskUpdate, userId: string): Promise<string[]> {
    if (tagIds !== undefined) {
      return this.taskTags.saveTagIds({ taskId: id, tagIds, userId });
    }

    const tagIdsByTask = await this.taskTags.findTagIds([id], userId);
    return tagIdsByTask.get(id) ?? [];
  }

  private insertTask(
    { groups: _groups, steps: _steps, tagIds: _tagIds, due, repeat, ...fields }: NewTask,
    id: string | undefined
  ) {
    return this.transaction
      .insert(task)
      .values({ ...fields, id, ...toDueColumns(due), repeat })
      .onConflictDoNothing()
      .returning(taskColumns);
  }

  private async findOperationTask(operationId: string | undefined, userId: string): Promise<Task> {
    const matchesOperation = ownedOperation(operationId, userId);
    const [found] = await this.findTasksWithSteps(matchesOperation, userId);

    if (found === undefined) {
      throw new Error('PostgreSQL found no task with the operation ID that blocked the insert');
    }

    return found;
  }

  private async insertSteps(taskId: string, steps: StepUpdate[], userId: string): Promise<Step[]> {
    const tracks = steps.map(({ music }) => (music?.type === 'track' ? music.track : null));
    const savedTracks = tracks.filter(values => values !== null);

    if (savedTracks.length > 0) {
      await this.trackRepository.saveTracks(savedTracks, userId);
    }

    const rows = steps.map(({ music, ...stepUpdate }, position) => {
      const values = tracks[position] ?? null;
      const musicTrackId = values && this.trackRepository.toTrackId(values, userId);
      return { ...stepUpdate, ...toMusicColumns(music), musicTrackId, taskId, position, userId };
    });
    const keptRows = await this.insertFreeSteps(rows);
    const keptPositions = keptRows.map(row => row.position);
    const takenRows = rows.filter(row => !keptPositions.includes(row.position));
    const rowsWithNewIds = takenRows.map(row => ({ ...row, id: undefined }));
    const newRows = takenRows.length === 0 ? [] : await this.insertFreeSteps(rowsWithNewIds);
    const savedRows = [...keptRows, ...newRows];
    const orderedRows = savedRows.sort((first, second) => first.position - second.position);
    return orderedRows.map(row => toStep(row, tracks[row.position] ?? null));
  }

  private insertFreeSteps(rows: (typeof step.$inferInsert)[]) {
    const insert = this.transaction.insert(step).values(rows);
    return insert.onConflictDoNothing({ target: step.id }).returning(stepColumns);
  }

  private async findTasksWithSteps(matchesTasks: SQL | undefined, userId: string): Promise<Task[]> {
    const stepOfTask = ownedStepsOf(task.id, userId);
    const trackOfStep = eq(track.id, step.musicTrackId);
    const rows = await this.transaction
      .select({ task: taskColumns, step: stepColumns, track: trackColumns })
      .from(task)
      .leftJoin(step, stepOfTask)
      .leftJoin(track, trackOfStep)
      .where(matchesTasks)
      .orderBy(task.createdAt, task.sequence, step.position);
    const found = new Map<string, { row: (typeof rows)[number]['task']; steps: Step[] }>();

    for (const { task: taskRow, step: stepRow, track: trackRow } of rows) {
      const entry = found.get(taskRow.id) ?? { row: taskRow, steps: [] };
      found.set(taskRow.id, entry);

      if (stepRow !== null) {
        const savedStep = toStep(stepRow, trackRow);
        entry.steps.push(savedStep);
      }
    }

    const groupsByTask = await this.stepGroups.findGroups([...found.keys()], userId);
    const tagIdsByTask = await this.taskTags.findTagIds([...found.keys()], userId);
    return [...found].map(([id, { row, steps }]) => {
      const groups = groupsByTask.get(id) ?? [];
      return toTask(row, { groups, steps, tagIds: tagIdsByTask.get(id) ?? [] });
    });
  }
}

function toStepsOfSavedGroups(steps: StepUpdate[], savedGroups: SavedStepGroup[]): StepUpdate[] {
  return steps.map(step => {
    const saved = savedGroups.find(({ requestedId }) => requestedId === step.groupId);
    return saved === undefined ? step : { ...step, groupId: saved.group.id };
  });
}

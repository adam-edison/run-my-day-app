import type {
  ProjectIdRequest,
  ProjectTaskRequest,
  UpdateProjectRequest,
} from '@run-my-day/core/project';
import { and, eq, inArray } from 'drizzle-orm';

import type { DatabaseTransaction } from '../database/database.domain';
import type {
  NewProject,
  ProjectRepositoryInput,
  ProjectRepositoryInterface,
  SavedProject,
} from './project.domain';
import {
  ProjectNotFoundError,
  ProjectTaskMissingError,
  ProjectTaskMovedError,
} from './project.error';
import { projectTask } from './project-task.schema';
import { project } from './project.schema';

const projectColumns = {
  id: project.id,
  createdAt: project.createdAt,
  name: project.name,
  order: project.order,
  startDate: project.startDate,
};

const projectTaskColumns = {
  projectId: projectTask.projectId,
  taskId: projectTask.taskId,
};

const FOREIGN_KEY_VIOLATION = '23503';

const UNIQUE_VIOLATION = '23505';

type ProjectRow = Pick<typeof project.$inferSelect, keyof typeof projectColumns>;

export class ProjectRepository implements ProjectRepositoryInterface {
  private readonly transaction: DatabaseTransaction;

  constructor({ databaseTransaction }: ProjectRepositoryInput) {
    this.transaction = databaseTransaction;
  }

  async createProject({ name, userId }: NewProject): Promise<SavedProject> {
    const [row] = await this.transaction
      .insert(project)
      .values({ name, order: 'inOrder', userId })
      .returning(projectColumns);

    if (row === undefined) {
      throw new Error('PostgreSQL returned no project after inserting it');
    }

    return toSavedProject(row, []);
  }

  async findProjects(userId: string): Promise<SavedProject[]> {
    const ownedByUser = eq(project.userId, userId);
    const rows = await this.transaction
      .select(projectColumns)
      .from(project)
      .where(ownedByUser)
      .orderBy(project.createdAt, project.sequence);
    return this.withTasks(rows, userId);
  }

  async getProject({ id }: ProjectIdRequest, userId: string): Promise<SavedProject> {
    const matchesProject = ownedProject(id, userId);
    const rows = await this.transaction.select(projectColumns).from(project).where(matchesProject);
    return this.toFoundProject(rows, userId);
  }

  async lockProject({ id }: ProjectIdRequest, userId: string): Promise<SavedProject> {
    const matchesProject = ownedProject(id, userId);
    const rows = await this.transaction
      .select(projectColumns)
      .from(project)
      .where(matchesProject)
      .for('update');
    return this.toFoundProject(rows, userId);
  }

  async updateProject(
    { id, name, order, startDate, tasks }: UpdateProjectRequest,
    userId: string
  ): Promise<SavedProject> {
    const matchesProject = ownedProject(id, userId);
    const [row] = await this.transaction
      .update(project)
      .set({ name, order, startDate })
      .where(matchesProject)
      .returning(projectColumns);

    if (row === undefined) {
      throw new ProjectNotFoundError();
    }

    const belongsToProject = ownedProjectTasks([id], userId);
    await this.transaction.delete(projectTask).where(belongsToProject);
    await this.insertTasks(id, tasks, userId);
    return toSavedProject(row, tasks);
  }

  async deleteProject({ id }: ProjectIdRequest, userId: string): Promise<void> {
    const matchesProject = ownedProject(id, userId);
    const [row] = await this.transaction
      .delete(project)
      .where(matchesProject)
      .returning({ id: project.id });

    if (row === undefined) {
      throw new ProjectNotFoundError();
    }
  }

  private async insertTasks(
    projectId: string,
    tasks: ProjectTaskRequest[],
    userId: string
  ): Promise<void> {
    if (tasks.length === 0) {
      return;
    }

    const taskIds = tasks.map(({ taskId }) => taskId);
    const namesTasks = inArray(projectTask.taskId, taskIds);
    const ownedByUser = eq(projectTask.userId, userId);
    const inOtherProjects = and(namesTasks, ownedByUser);
    await this.transaction.delete(projectTask).where(inOtherProjects);
    const rows = taskIds.map((taskId, position) => ({ taskId, projectId, position, userId }));
    await this.transaction.insert(projectTask).values(rows).catch(toProjectTaskError);
  }

  private async toFoundProject(rows: ProjectRow[], userId: string): Promise<SavedProject> {
    const [found] = await this.withTasks(rows, userId);

    if (found === undefined) {
      throw new ProjectNotFoundError();
    }

    return found;
  }

  private async withTasks(rows: ProjectRow[], userId: string): Promise<SavedProject[]> {
    if (rows.length === 0) {
      return [];
    }

    const projectIds = rows.map(row => row.id);
    const belongsToProjects = ownedProjectTasks(projectIds, userId);
    const taskRows = await this.transaction
      .select(projectTaskColumns)
      .from(projectTask)
      .where(belongsToProjects)
      .orderBy(projectTask.position);
    return rows.map(row => {
      const projectRows = taskRows.filter(taskRow => taskRow.projectId === row.id);
      const tasks = projectRows.map(({ taskId }) => ({ taskId }));
      return toSavedProject(row, tasks);
    });
  }
}

function toSavedProject(
  { id, createdAt, name, order, startDate }: ProjectRow,
  tasks: ProjectTaskRequest[]
): SavedProject {
  return { id, createdAt: createdAt.toISOString(), name, order, startDate, tasks };
}

function ownedProject(id: string, userId: string) {
  const matchesId = eq(project.id, id);
  const ownedByUser = eq(project.userId, userId);
  return and(matchesId, ownedByUser);
}

function ownedProjectTasks(projectIds: string[], userId: string) {
  const belongsToProjects = inArray(projectTask.projectId, projectIds);
  const ownedByUser = eq(projectTask.userId, userId);
  return and(belongsToProjects, ownedByUser);
}

function toProjectTaskError(error: unknown): never {
  if (hasDatabaseErrorCode(error, FOREIGN_KEY_VIOLATION)) {
    throw new ProjectTaskMissingError();
  }

  if (hasDatabaseErrorCode(error, UNIQUE_VIOLATION)) {
    throw new ProjectTaskMovedError();
  }

  throw error;
}

function hasDatabaseErrorCode(error: unknown, code: string): boolean {
  return (
    error instanceof Error &&
    typeof error.cause === 'object' &&
    error.cause !== null &&
    'code' in error.cause &&
    error.cause.code === code
  );
}

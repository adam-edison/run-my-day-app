import { randomUUID } from 'node:crypto';

import type { ProjectIdRequest, UpdateProjectRequest } from '@run-my-day/core/project';

import type {
  NewProject,
  ProjectRepositoryInterface,
  SavedProject,
} from '../../../src/project/project.domain';
import { ProjectNotFoundError } from '../../../src/project/project.error';

export class ProjectRepositoryFake implements ProjectRepositoryInterface {
  private readonly projectsByUser = new Map<string, SavedProject[]>();

  async createProject({ name, userId }: NewProject): Promise<SavedProject> {
    const project: SavedProject = {
      id: randomUUID(),
      createdAt: new Date().toISOString(),
      name,
      order: 'inOrder',
      startDate: null,
      tasks: [],
    };
    this.projectsByUser.set(userId, [...this.readProjects(userId), project]);
    return structuredClone(project);
  }

  async findProjects(userId: string): Promise<SavedProject[]> {
    return structuredClone(this.readProjects(userId));
  }

  async getProject({ id }: ProjectIdRequest, userId: string): Promise<SavedProject> {
    return structuredClone(this.requireProject(id, userId));
  }

  async lockProject({ id }: ProjectIdRequest, userId: string): Promise<SavedProject> {
    return structuredClone(this.requireProject(id, userId));
  }

  async updateProject(
    { id, name, order, startDate, tasks }: UpdateProjectRequest,
    userId: string
  ): Promise<SavedProject> {
    const project = this.requireProject(id, userId);
    const taskIds = new Set(tasks.map(task => task.taskId));

    for (const other of this.readProjects(userId)) {
      other.tasks = other.tasks.filter(task => !taskIds.has(task.taskId));
    }

    Object.assign(project, { name, order, startDate, tasks: structuredClone(tasks) });
    return structuredClone(project);
  }

  async deleteProject({ id }: ProjectIdRequest, userId: string): Promise<void> {
    this.requireProject(id, userId);
    const kept = this.readProjects(userId).filter(project => project.id !== id);
    this.projectsByUser.set(userId, kept);
  }

  private readProjects(userId: string): SavedProject[] {
    return this.projectsByUser.get(userId) ?? [];
  }

  private requireProject(id: string, userId: string): SavedProject {
    const project = this.readProjects(userId).find(saved => saved.id === id);

    if (project === undefined) {
      throw new ProjectNotFoundError();
    }

    return project;
  }
}

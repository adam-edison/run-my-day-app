import type {
  CreateProjectRequest,
  Project,
  ProjectIdRequest,
  ProjectTaskRequest,
  UpdateProjectRequest,
} from '@run-my-day/core/project';

import type { api } from '../api/api.domain';
import type { SignedInUser } from '../authentication/authentication.domain';
import type { DatabaseTransaction } from '../database/database.domain';
import type { TaskRepositoryInterface, TaskServiceInterface } from '../task/task.domain';

export interface NewProject extends CreateProjectRequest {
  userId: string;
}

export interface SavedProject extends Omit<Project, 'tasks'> {
  tasks: ProjectTaskRequest[];
}

export interface ProjectRepositoryInterface {
  createProject(project: NewProject): Promise<SavedProject>;
  findProjects(userId: string): Promise<SavedProject[]>;
  getProject(request: ProjectIdRequest, userId: string): Promise<SavedProject>;
  lockProject(request: ProjectIdRequest, userId: string): Promise<SavedProject>;
  updateProject(update: UpdateProjectRequest, userId: string): Promise<SavedProject>;
  deleteProject(request: ProjectIdRequest, userId: string): Promise<void>;
}

export interface ProjectServiceInterface {
  createProject(request: CreateProjectRequest): Promise<Project>;
  findProjects(): Promise<Project[]>;
  getProject(request: ProjectIdRequest): Promise<Project>;
  updateProject(request: UpdateProjectRequest): Promise<Project>;
  deleteProject(request: ProjectIdRequest): Promise<void>;
}

export interface ProjectRepositoryInput {
  databaseTransaction: DatabaseTransaction;
}

export interface ProjectServiceInput {
  signedInUser: SignedInUser;
  projectRepository: ProjectRepositoryInterface;
  taskRepository: TaskRepositoryInterface;
  taskService: TaskServiceInterface;
}

export interface ProjectControllerInput {
  userTransactionMiddleware: { signedInApi: ReturnType<typeof api.use> };
}

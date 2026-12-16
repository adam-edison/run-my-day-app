import type {
  CreateProjectRequest,
  Project,
  ProjectIdRequest,
  ProjectTaskRequest,
  UpdateProjectRequest,
} from '@run-my-day/core/project';
import type { Task } from '@run-my-day/core/task';

import type { TaskRepositoryInterface, TaskServiceInterface } from '../task/task.domain';
import type {
  ProjectRepositoryInterface,
  ProjectServiceInput,
  ProjectServiceInterface,
  SavedProject,
} from './project.domain';
import { ProjectTaskMissingError, RecurringProjectTaskError } from './project.error';

export class ProjectService implements ProjectServiceInterface {
  private readonly projectRepository: ProjectRepositoryInterface;
  private readonly taskRepository: TaskRepositoryInterface;
  private readonly taskService: TaskServiceInterface;
  private readonly userId: string;

  constructor({
    signedInUser,
    projectRepository,
    taskRepository,
    taskService,
  }: ProjectServiceInput) {
    this.userId = signedInUser.id;
    this.projectRepository = projectRepository;
    this.taskRepository = taskRepository;
    this.taskService = taskService;
  }

  async createProject({ name }: CreateProjectRequest): Promise<Project> {
    const saved = await this.projectRepository.createProject({ name, userId: this.userId });
    return { ...saved, tasks: [] };
  }

  async findProjects(): Promise<Project[]> {
    const saved = await this.projectRepository.findProjects(this.userId);
    const projectTasks = saved.flatMap(project => project.tasks);
    const tasksById = await this.findTasks(projectTasks);
    return saved.map(project => toProject(project, tasksById));
  }

  async getProject(request: ProjectIdRequest): Promise<Project> {
    const saved = await this.projectRepository.getProject(request, this.userId);
    const tasksById = await this.findTasks(saved.tasks);
    return toProject(saved, tasksById);
  }

  async updateProject(request: UpdateProjectRequest): Promise<Project> {
    await this.projectRepository.lockProject(request, this.userId);
    const tasksById = await this.findTasks(request.tasks);

    if (tasksById.size < request.tasks.length) {
      throw new ProjectTaskMissingError();
    }

    const tasks = [...tasksById.values()];

    if (tasks.some(task => task.repeat !== null)) {
      throw new RecurringProjectTaskError();
    }

    const saved = await this.projectRepository.updateProject(request, this.userId);
    return toProject(saved, tasksById);
  }

  async deleteProject(request: ProjectIdRequest): Promise<void> {
    const saved = await this.projectRepository.lockProject(request, this.userId);

    for (const { taskId } of saved.tasks) {
      await this.taskService.deleteTask({ id: taskId });
    }

    await this.projectRepository.deleteProject(request, this.userId);
  }

  private async findTasks(projectTasks: ProjectTaskRequest[]): Promise<Map<string, Task>> {
    const taskIds = projectTasks.map(projectTask => projectTask.taskId);
    const tasks = await this.taskRepository.findTasksByIds(taskIds, this.userId);
    const tasksWithIds = tasks.map(task => [task.id, task] as const);
    return new Map(tasksWithIds);
  }
}

function toProject(project: SavedProject, tasksById: Map<string, Task>): Project {
  const tasks = project.tasks.map(({ taskId }) => {
    const task = tasksById.get(taskId);

    if (task === undefined) {
      throw new Error('A project names a task that the signed-in user does not have');
    }

    return task;
  });
  return { ...project, tasks };
}

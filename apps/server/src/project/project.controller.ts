import { ORPCError } from '@orpc/server';

import { resolveApiResult } from '../api/api.domain';
import type { ProjectControllerInput } from './project.domain';
import {
  ProjectNotFoundError,
  ProjectTaskMissingError,
  ProjectTaskMovedError,
  RecurringProjectTaskError,
} from './project.error';

export class ProjectController {
  readonly routes;

  constructor(input: ProjectControllerInput) {
    this.routes = this.createRoutes(input);
  }

  private createRoutes({ userTransactionMiddleware }: ProjectControllerInput) {
    const { projects } = userTransactionMiddleware.signedInApi;
    return {
      create: projects.create.handler(({ context, input }) =>
        context.scope.cradle.projectService.createProject(input)
      ),
      list: projects.list.handler(({ context }) =>
        context.scope.cradle.projectService.findProjects()
      ),
      get: projects.get.handler(({ context, input }) => {
        const result = context.scope.cradle.projectService.getProject(input);
        return resolveApiResult(result, toProjectApiError);
      }),
      update: projects.update.handler(({ context, input }) => {
        const result = context.scope.cradle.projectService.updateProject(input);
        return resolveApiResult(result, toProjectApiError);
      }),
      delete: projects.delete.handler(async ({ context, input }) => {
        const result = context.scope.cradle.projectService.deleteProject(input);
        await resolveApiResult(result, toProjectApiError);
        return {};
      }),
    };
  }
}

function toProjectApiError(error: unknown): unknown {
  if (error instanceof ProjectNotFoundError) {
    return new ORPCError('NOT_FOUND');
  }

  if (error instanceof ProjectTaskMissingError || error instanceof ProjectTaskMovedError) {
    return new ORPCError('CONFLICT', { message: error.message });
  }

  if (error instanceof RecurringProjectTaskError) {
    return new ORPCError('UNPROCESSABLE_CONTENT', { message: error.message });
  }

  return error;
}

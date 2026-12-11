import type { AuthenticationInterface } from '@run-my-day/core/authentication';
import type { HealthApiInterface } from '@run-my-day/core/health';
import type { SignInEffects } from '@run-my-day/core/authentication';
import type { SignOutEffects } from '@run-my-day/core/sign-out';
import type { RoutineEditorApiInterface } from '@run-my-day/core/routine-editor';
import type { RoutineApiInterface } from '@run-my-day/core/routine-screen';
import type { TaskEditorApiInterface } from '@run-my-day/core/task-editor';
import type { TaskApiInterface } from '@run-my-day/core/task-screen';
import type { TaskCommentApiInterface } from '@run-my-day/core/task-comment-list';

import type {
  RememberedSignInInterface,
  SessionStateInterface,
} from './authentication/authentication.domain';

export interface AppClients {
  taskApi: TaskApiInterface & TaskEditorApiInterface;
  taskCommentApi: TaskCommentApiInterface;
  routineApi: RoutineApiInterface & RoutineEditorApiInterface;
  healthApi: HealthApiInterface;
  authentication: AuthenticationInterface;
  authenticationEffects: SignInEffects & SignOutEffects;
  sessionState: SessionStateInterface;
  rememberedSignIn: RememberedSignInInterface;
}

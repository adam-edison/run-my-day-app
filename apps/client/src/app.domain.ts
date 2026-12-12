import type { AuthenticationInterface } from '@run-my-day/core/authentication';
import type { HealthApiInterface } from '@run-my-day/core/health';
import type { SignInEffects } from '@run-my-day/core/authentication';
import type { SignOutEffects } from '@run-my-day/core/sign-out';
import type { TaskEditorApiInterface } from '@run-my-day/core/task-editor';
import type { TaskApiInterface } from '@run-my-day/core/task-screen';

import type {
  RememberedSignInInterface,
  SessionStateInterface,
} from './authentication/authentication.domain';
import type { CopiedStepsInterface } from './task/task.domain';

export interface AppClients {
  taskApi: TaskApiInterface & TaskEditorApiInterface;
  copiedSteps: CopiedStepsInterface;
  healthApi: HealthApiInterface;
  authentication: AuthenticationInterface;
  authenticationEffects: SignInEffects & SignOutEffects;
  sessionState: SessionStateInterface;
  rememberedSignIn: RememberedSignInInterface;
}

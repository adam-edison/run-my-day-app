import { asValue } from 'awilix';

import type { AppContainer } from '../app.container';
import type { UserTaskRunnerInterface } from './day-end.domain';

export function createUserTaskRunner({
  appContainer,
}: {
  appContainer: AppContainer;
}): UserTaskRunnerInterface {
  return {
    moveOnMissedTasks: userId => {
      const scope = appContainer.createScope();
      scope.register({ signedInUser: asValue({ id: userId }) });
      return scope.cradle.databaseClient.runAsUser({
        userId,
        run: async databaseTransaction => {
          scope.register({ databaseTransaction: asValue(databaseTransaction) });
          await scope.cradle.taskService.moveOnMissedTasks();
        },
      });
    },
  };
}

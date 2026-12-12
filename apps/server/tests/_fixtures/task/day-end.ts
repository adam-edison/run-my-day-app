import { asValue } from 'awilix';

import type { AppContainer } from '../../../src/app.container';

export async function moveOnMissedTasks(appContainer: AppContainer, userId: string) {
  const scope = appContainer.createScope();
  scope.register({ signedInUser: asValue({ id: userId }) });

  await scope.cradle.databaseClient.runAsUser({
    userId,
    run: async databaseTransaction => {
      scope.register({ databaseTransaction: asValue(databaseTransaction) });
      await scope.cradle.taskService.moveOnMissedTasks();
    },
  });
}

import type { DatabaseTransaction } from '../../../src/database/database.domain';
import type { QueryHook } from './database.domain';

export function runAfterFirstQuery(
  transaction: DatabaseTransaction,
  hook: () => Promise<void>
): DatabaseTransaction {
  const state: QueryHook = { hook, hasRun: false };
  return new Proxy(transaction, {
    get(target, property) {
      const value: unknown = Reflect.get(target, property);
      return property === 'select' && typeof value === 'function'
        ? (...args: unknown[]) => hookBuilder(value.apply(target, args), state)
        : value;
    },
  });
}

function hookBuilder(builder: object, state: QueryHook): object {
  return new Proxy(builder, {
    get(target, property) {
      const value: unknown = Reflect.get(target, property);

      if (property === 'then' && typeof value === 'function') {
        return (resolve: (result: unknown) => void, reject: (error: unknown) => void) =>
          value
            .call(target, (result: unknown) => runHookOnce(state, result), reject)
            .then(resolve, reject);
      }

      return typeof value === 'function'
        ? (...args: unknown[]) => hookBuilder(value.apply(target, args), state)
        : value;
    },
  });
}

async function runHookOnce(state: QueryHook, result: unknown): Promise<unknown> {
  if (!state.hasRun) {
    state.hasRun = true;
    await state.hook();
  }

  return result;
}

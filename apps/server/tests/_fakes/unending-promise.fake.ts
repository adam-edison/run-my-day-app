export function createUnendingPromise<Result = void>(): Promise<Result> {
  return new Promise<Result>(() => undefined);
}

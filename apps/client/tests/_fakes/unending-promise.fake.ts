export function createUnendingPromise<Result>(): Promise<Result> {
  return new Promise<Result>(() => undefined);
}

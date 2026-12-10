export type ApiRequest<Result> = (signal: AbortSignal) => Promise<Result>;

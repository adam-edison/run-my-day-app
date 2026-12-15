export type BuildSupportStatus = 'supported' | 'unsupported';

export interface ContractVersionCheckInterface {
  checkResponse(response: Response): void;
  getSnapshot(): BuildSupportStatus;
  subscribe(onChange: () => void): () => void;
}

export interface AppUpdateInterface {
  start(): void;
  isUpdateWaiting(): boolean;
  subscribe(onChange: () => void): () => void;
  reloadIntoNewBuild(): Promise<void>;
  reloadIntoSupportedBuild(): Promise<void>;
}

export interface UpdatableRegistration {
  update(): Promise<unknown>;
}

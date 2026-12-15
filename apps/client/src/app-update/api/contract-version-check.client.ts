import {
  CONTRACT_VERSION,
  isBelowLowestSupportedVersion,
  LOWEST_SUPPORTED_CONTRACT_VERSION_HEADER,
} from '@run-my-day/core/contract-version';

import type { ContractVersionCheckInterface, BuildSupportStatus } from '../app-update.domain';

export class ContractVersionCheckClient implements ContractVersionCheckInterface {
  private buildSupportStatus: BuildSupportStatus = 'supported';
  private readonly listeners = new Set<() => void>();
  private readonly buildContractVersion: string;

  constructor(buildContractVersion: string = CONTRACT_VERSION) {
    this.buildContractVersion = buildContractVersion;
  }

  checkResponse(response: Response): void {
    const lowestSupportedVersion = response.headers.get(LOWEST_SUPPORTED_CONTRACT_VERSION_HEADER);
    if (lowestSupportedVersion === null) {
      return;
    }

    const isBelow = isBelowLowestSupportedVersion(
      this.buildContractVersion,
      lowestSupportedVersion
    );
    if (!isBelow) {
      return;
    }

    this.buildSupportStatus = 'unsupported';
    this.listeners.forEach(listener => listener());
  }

  getSnapshot(): BuildSupportStatus {
    return this.buildSupportStatus;
  }

  subscribe(onChange: () => void): () => void {
    this.listeners.add(onChange);
    return () => this.listeners.delete(onChange);
  }
}

import {
  CONTRACT_VERSION,
  LOWEST_SUPPORTED_CONTRACT_VERSION_HEADER,
  toLowestSupportedContractVersion,
} from '@run-my-day/core/contract-version';
import type { Express, NextFunction, Request, Response } from 'express';

export class ContractVersionMiddleware {
  register(app: Express): void {
    app.use((_request: Request, response: Response, next: NextFunction) =>
      this.setLowestSupportedVersionHeader(response, next)
    );
  }

  private setLowestSupportedVersionHeader(response: Response, next: NextFunction): void {
    const lowestSupportedVersion = toLowestSupportedContractVersion(CONTRACT_VERSION);
    response.set(LOWEST_SUPPORTED_CONTRACT_VERSION_HEADER, lowestSupportedVersion);
    next();
  }
}

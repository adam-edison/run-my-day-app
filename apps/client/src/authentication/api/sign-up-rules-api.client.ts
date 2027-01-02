import type { SignUpRules } from '@run-my-day/core/contract';
import type { SignUpRulesApiInterface } from '@run-my-day/core/create-account';

import type { ServerConnectionInterface } from '../../server-connection/server-connection.domain';
import { isServerRequestFailure } from '../../server-connection/server-connection.error';
import type { SignUpRulesApiClientInput } from '../authentication.domain';

export class SignUpRulesApiClient implements SignUpRulesApiInterface {
  private readonly serverConnection: ServerConnectionInterface;

  constructor({ serverConnection }: SignUpRulesApiClientInput) {
    this.serverConnection = serverConnection;
  }

  async readRules(signal: AbortSignal): Promise<SignUpRules> {
    try {
      return await this.serverConnection.rpc.signUpRules({}, { signal });
    } catch (error) {
      if (isServerRequestFailure(error)) {
        return { needsInvitationCode: false };
      }

      throw error;
    }
  }
}

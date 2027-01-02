import type { SignUpRules } from '@run-my-day/core/contract';

import type { AppConfig } from '../app-config.domain';
import type { SignUpRulesReaderInterface } from './sign-up-rules.domain';

export class SignUpRulesService implements SignUpRulesReaderInterface {
  private readonly needsInvitationCode: boolean;

  constructor({ config }: { config: AppConfig }) {
    this.needsInvitationCode = config.authentication.isInvitationCodeRequired;
  }

  readRules(): SignUpRules {
    return { needsInvitationCode: this.needsInvitationCode };
  }
}

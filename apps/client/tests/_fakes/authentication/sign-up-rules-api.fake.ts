import type { SignUpRules } from '@run-my-day/core/contract';
import type { SignUpRulesApiInterface } from '@run-my-day/core/create-account';

export class SignUpRulesApiFake implements SignUpRulesApiInterface {
  private readonly rules: SignUpRules;

  constructor(rules: SignUpRules = { needsInvitationCode: false }) {
    this.rules = rules;
  }

  async readRules(_signal: AbortSignal): Promise<SignUpRules> {
    return this.rules;
  }
}

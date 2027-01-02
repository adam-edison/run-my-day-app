import type { SignUpRules } from '@run-my-day/core/contract';

export interface SignUpRulesReaderInterface {
  readRules(): SignUpRules;
}

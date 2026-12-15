import type {
  PasswordEstimator,
  PasswordScore,
  PasswordStrengthInterface,
} from '../../../src/authentication/authentication.domain';

export class PasswordStrengthFake implements PasswordStrengthInterface {
  private readonly scores: Record<string, PasswordScore>;

  constructor(scores: Record<string, PasswordScore> = {}) {
    this.scores = scores;
  }

  async loadEstimator(): Promise<PasswordEstimator> {
    return {
      score: password => this.scores[password] ?? 0,
    };
  }
}

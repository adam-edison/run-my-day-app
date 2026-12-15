import type {
  PasswordEstimator,
  PasswordScore,
  PasswordStrengthInterface,
} from '../authentication.domain';

export class PasswordStrengthClient implements PasswordStrengthInterface {
  private estimator: Promise<PasswordEstimator> | null = null;

  loadEstimator(): Promise<PasswordEstimator> {
    this.estimator ??= this.createEstimator().catch((error: unknown) => {
      this.estimator = null;
      throw error;
    });
    return this.estimator;
  }

  private async createEstimator(): Promise<PasswordEstimator> {
    const [{ ZxcvbnFactory }, common, english] = await Promise.all([
      import('@zxcvbn-ts/core'),
      import('@zxcvbn-ts/language-common'),
      import('@zxcvbn-ts/language-en'),
    ]);
    const factory = new ZxcvbnFactory({
      dictionary: { ...common.dictionary, ...english.dictionary },
      graphs: common.adjacencyGraphs,
      translations: english.translations,
      useLevenshteinDistance: true,
    });

    return {
      score(password: string, userInputs: string[]): PasswordScore {
        return factory.check(password, userInputs).score;
      },
    };
  }
}

export class GitHubError extends Error {
  constructor(
    message: string,
    readonly status?: number
  ) {
    super(message);
    this.name = 'GitHubError';
  }
}

const NOT_FOUND_STATUS = 404;

export async function explainMissing<Result>(
  subject: string,
  request: Promise<Result>
): Promise<Result> {
  try {
    return await request;
  } catch (error) {
    if (error instanceof GitHubError && error.status === NOT_FOUND_STATUS) {
      throw new GitHubError(`GitHub has no ${subject}`, NOT_FOUND_STATUS);
    }

    throw error;
  }
}

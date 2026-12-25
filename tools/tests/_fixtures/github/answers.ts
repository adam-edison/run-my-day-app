export const CUT_OFF = Symbol('GitHub stops in the middle of its answer');
export const NEVER = Symbol('GitHub never answers');

export class Refusal {
  constructor(
    readonly status: number,
    readonly message: string,
    readonly headers: Record<string, string> = {}
  ) {}
}

export class Pages {
  readonly pages: unknown[];

  constructor(...pages: unknown[]) {
    this.pages = pages;
  }
}

export class InTurn {
  private readonly answers: unknown[];

  constructor(...answers: unknown[]) {
    this.answers = answers;
  }

  next(): unknown {
    return this.answers.length > 1 ? this.answers.shift() : this.answers[0];
  }
}

export function makeIssue(number: number, changes: object = {}): object {
  return {
    id: number * 1000,
    number,
    user: { login: 'developer' },
    title: `Ticket ${number}`,
    state: 'open',
    milestone: null,
    labels: [],
    html_url: `https://github.com/o/r/issues/${number}`,
    body: `Text of ${number}`,
    ...changes,
  };
}

export function makePull(number: number, changes: object = {}): object {
  return {
    number,
    node_id: `pull-node-${number}`,
    user: { login: 'developer' },
    title: `Pull request ${number}`,
    state: 'open',
    draft: false,
    merged_at: null,
    mergeable: true,
    mergeable_state: 'clean',
    head: { ref: '38-scan-folders', sha: 'abc123' },
    base: { ref: 'main' },
    html_url: `https://github.com/o/r/pull/${number}`,
    body: `Text of ${number}`,
    ...changes,
  };
}

export function makeComment(id: number, body: string, login = 'developer'): object {
  return {
    id,
    user: { login },
    created_at: '2026-12-24T10:00:00Z',
    html_url: `https://github.com/o/r/issues/38#issuecomment-${id}`,
    body,
  };
}

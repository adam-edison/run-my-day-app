import { describe, expect, it } from 'vitest';

import { namePullRequest } from '../../github/ticket-branch.domain';

describe('the title of a pull request', () => {
  it('starts with the ticket number of the branch', () => {
    expect(namePullRequest('38-scan-folders', 'Scan folders')).toBe('#38: Scan folders');
  });

  it('stays as given when the branch has no ticket number', () => {
    expect(namePullRequest('read-build-order', 'Read the order')).toBe('Read the order');
  });

  it('does not get the ticket number twice', () => {
    expect(namePullRequest('38-scan-folders', '#38: Scan folders')).toBe('#38: Scan folders');
  });
});

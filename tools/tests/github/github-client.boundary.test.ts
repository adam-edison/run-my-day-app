import { describe, expect, it } from 'vitest';

import { runCommand } from '../../github/commands/run-command';
import { readGhToken } from '../../github/github-token';
import {
  CUT_OFF,
  InTurn,
  makeComment,
  makeIssue,
  Pages,
  Refusal,
} from '../_fixtures/github/answers';
import { writeBodyFile } from '../_fixtures/github/body-file';
import { connectWithAnswers, listChanges } from '../_fixtures/github/connected-github';

describe('sending requests to GitHub', () => {
  describe('when GitHub asks for a wait within the limit of the client', () => {
    it('waits, and then sends the request again', async () => {
      const limit = new Refusal(429, 'You exceeded a secondary rate limit', { 'retry-after': '1' });
      const answers = { 'issues/38': new InTurn(limit, makeIssue(38, { title: 'Scan folders' })) };
      const { github, fake } = await connectWithAnswers(answers, { longestWaitSeconds: 2 });

      const output = await runCommand(github, ['tickets', 'show', '38']);

      expect(output).toContain('#38 | Open | No milestone | Scan folders');
      expect(fake.requests).toHaveLength(2);
    });
  });

  describe('when GitHub asks for a longer wait', () => {
    it('stops, and says when to try again', async () => {
      const resetSeconds = Math.floor(Date.now() / 1000) + 1800;
      const answers = {
        'issues/38': new Refusal(403, 'API rate limit exceeded', {
          'x-ratelimit-remaining': '0',
          'x-ratelimit-reset': String(resetSeconds),
        }),
      };
      const { github, fake } = await connectWithAnswers(answers, { longestWaitSeconds: 120 });

      const showing = runCommand(github, ['tickets', 'show', '38']);

      await expect(showing).rejects.toThrow(
        /^GitHub's request limit is reached\. Try again at \d\d:\d\d:\d\d$/
      );
      expect(fake.requests).toHaveLength(1);
    });
  });

  describe('when GitHub fails once for a request that only reads', () => {
    it('sends the request again', async () => {
      const answers = { 'issues/38': new InTurn(new Refusal(502, 'Bad Gateway'), makeIssue(38)) };
      const { github, fake } = await connectWithAnswers(answers);

      const output = await runCommand(github, ['tickets', 'show', '38']);

      expect(output).toContain('#38 | Open');
      expect(fake.requests).toHaveLength(2);
    });
  });

  describe('when GitHub fails for a request that creates something', () => {
    it('sends it only once, and says that it may have worked', async () => {
      const answers = { 'POST issues/38/comments': new Refusal(502, 'Bad Gateway') };
      const { github, fake } = await connectWithAnswers(answers);
      const path = await writeBodyFile('Done.');

      const adding = runCommand(github, ['comments', 'add', '38', '--body-file', path]);

      await expect(adding).rejects.toThrow(
        'GitHub failed: Bad Gateway. ' +
          'The change may still have worked, so look before you send it again'
      );
      expect(listChanges(fake)).toHaveLength(1);
    });
  });

  describe('when an answer stops in the middle', () => {
    it('sends a request that only reads again', async () => {
      const comments = [makeComment(1, 'First')];
      const answers = { 'issues/38/comments': new InTurn(CUT_OFF, comments) };
      const { github } = await connectWithAnswers(answers);

      const output = await runCommand(github, ['comments', 'list', '38']);

      expect(output).toContain('First');
    });

    it('fails when the next answer stops too, and does not show an empty list', async () => {
      const { github, fake } = await connectWithAnswers({ 'issues/38/comments': CUT_OFF });

      const listing = runCommand(github, ['comments', 'list', '38']);

      await expect(listing).rejects.toThrow('GitHub cannot be reached: ');
      expect(fake.requests).toHaveLength(2);
    });
  });

  describe('when a list has several pages', () => {
    it('shows the items of every page', async () => {
      const answers = {
        'issues/38/comments': new Pages([makeComment(1, 'First')], [makeComment(2, 'Second')]),
      };
      const { github } = await connectWithAnswers(answers);

      const output = await runCommand(github, ['comments', 'list', '38']);

      expect(output).toContain('First');
      expect(output).toContain('Second');
    });
  });

  describe('when GitHub does not know the ticket', () => {
    it('asks once, and names the ticket', async () => {
      const answers = { 'issues/99': new Refusal(404, 'Not Found') };
      const { github, fake } = await connectWithAnswers(answers);

      const showing = runCommand(github, ['tickets', 'show', '99']);

      await expect(showing).rejects.toThrow('GitHub has no ticket #99');
      expect(fake.requests).toHaveLength(1);
    });
  });

  describe('when GitHub refuses the sign-in', () => {
    it('says how to sign in', async () => {
      const answers = { 'issues/38': new Refusal(401, 'Bad credentials') };
      const { github } = await connectWithAnswers(answers);

      const showing = runCommand(github, ['tickets', 'show', '38']);

      await expect(showing).rejects.toThrow(
        'GitHub refused the sign-in of gh. Sign in with: gh auth login'
      );
    });
  });

  describe('when gh is not installed', () => {
    it('says so', async () => {
      const { github } = await connectWithAnswers(
        {},
        { readToken: () => readGhToken('/missing/gh') }
      );

      const showing = runCommand(github, ['tickets', 'show', '38']);

      await expect(showing).rejects.toThrow('gh is not installed, or is not on the PATH');
    });
  });

  describe('when GitHub cannot be reached', () => {
    it('gives the reason', async () => {
      const { github } = await connectWithAnswers({}, { apiUrl: 'http://127.0.0.1:1' });

      const showing = runCommand(github, ['tickets', 'show', '38']);

      await expect(showing).rejects.toThrow('GitHub cannot be reached: ');
    });
  });

  describe('when GitHub refuses a GraphQL request', () => {
    it('gives the reason', async () => {
      const answers = {
        'POST graphql': { data: null, errors: [{ message: 'Could not resolve the pull request' }] },
      };
      const { github } = await connectWithAnswers(answers);

      const listing = runCommand(github, ['threads', 'list', '801']);

      await expect(listing).rejects.toThrow(
        'GitHub refused the request: Could not resolve the pull request'
      );
    });
  });
});

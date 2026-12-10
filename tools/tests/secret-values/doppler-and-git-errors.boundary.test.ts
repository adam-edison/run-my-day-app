import { describe, expect, it } from 'vitest';

import {
  buildAnsweringBehavior,
  findDopplerProblems,
  findGitProblems,
  HANGING_BEHAVIOR,
} from '../_fixtures/secret-values/secret-value-check';

const SIGN_IN = 'Sign in with: doppler login';
const SUBJECT = 'Cannot read the dev Doppler config of the run-my-day project';
const UNREADABLE = `${SUBJECT}: the output is not a JSON object of text values. ${SIGN_IN}`;
const GIT_SUBJECT = 'Cannot read the staged files with git diff';

describe('commit blocking when Doppler or Git cannot be read', () => {
  describe('when the doppler command fails', () => {
    it('blocks the commit and hides the output', async () => {
      const script = 'echo plainly-fake-value; echo plainly-fake-value >&2; exit 1';
      const behavior = buildAnsweringBehavior(script);
      const problems = await findDopplerProblems(behavior);
      expect(problems).toEqual([`${SUBJECT}: the command failed. ${SIGN_IN}`]);
    });
  });

  describe('when all three config reads fail and dev fails last', () => {
    it('reports the failed dev read', async () => {
      const behavior = buildAnsweringBehavior('[ "$9" = dev ] && sleep 1; exit 1');
      const problems = await findDopplerProblems(behavior);
      expect(problems).toEqual([`${SUBJECT}: the command failed. ${SIGN_IN}`]);
    });
  });

  describe('when doppler must give up soon to read its saved copy', () => {
    it('limits doppler to 2 tries of 10 seconds', async () => {
      const script = `case "$*" in *"--attempts 2 --timeout 10s"*) echo '{}';; *) exit 1;; esac`;
      const behavior = buildAnsweringBehavior(script);
      const problems = await findDopplerProblems(behavior);
      expect(problems).toEqual([]);
    });
  });

  describe('when the doppler command never answers', () => {
    it('blocks the commit after the time limit', async () => {
      const problems = await findDopplerProblems(HANGING_BEHAVIOR);
      expect(problems).toEqual([
        `${SUBJECT}: the command did not answer within 0.2 seconds. ${SIGN_IN}`,
      ]);
    });
  });

  describe('when the doppler output is not JSON', () => {
    it('blocks the commit and hides the output', async () => {
      const behavior = buildAnsweringBehavior('echo plainly-fake-value');
      const problems = await findDopplerProblems(behavior);
      expect(problems).toEqual([UNREADABLE]);
    });
  });

  describe('when the doppler output is a list', () => {
    it('blocks the commit', async () => {
      const behavior = buildAnsweringBehavior(`echo '["plainly-fake-value"]'`);
      const problems = await findDopplerProblems(behavior);
      expect(problems).toEqual([UNREADABLE]);
    });
  });

  describe('when a doppler value is not text', () => {
    it('blocks the commit', async () => {
      const behavior = buildAnsweringBehavior(`echo '{"A":1}'`);
      const problems = await findDopplerProblems(behavior);
      expect(problems).toEqual([UNREADABLE]);
    });
  });

  describe('when the git command fails', () => {
    it('blocks the commit', async () => {
      const behavior = buildAnsweringBehavior('exit 1');
      const problems = await findGitProblems(behavior);
      expect(problems).toEqual([`${GIT_SUBJECT}: the command failed`]);
    });
  });

  describe('when the git command never answers', () => {
    it('blocks the commit after the time limit', async () => {
      const problems = await findGitProblems(HANGING_BEHAVIOR);
      expect(problems).toEqual([`${GIT_SUBJECT}: the command did not answer within 0.2 seconds`]);
    });
  });
});

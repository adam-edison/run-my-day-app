import { describe, expect, it } from 'vitest';

import { runCommand } from '../../github/commands/run-command';
import { makeComment } from '../_fixtures/github/answers';
import { writeBodyFile } from '../_fixtures/github/body-file';
import { connectWithAnswers, listChanges } from '../_fixtures/github/connected-github';

describe('the comment commands', () => {
  describe('when a comment is added', () => {
    it('ends with the hidden line once', async () => {
      const { github, fake } = await connectWithAnswers({});
      const path = await writeBodyFile('Done.\n\n<!-- run-my-day-harness -->\n');

      const output = await runCommand(github, ['comments', 'add', '38', '--body-file', path]);

      expect(output).toBe('Commented on #38: https://github.com/o/r/new-reply');
      expect(listChanges(fake)).toEqual([
        {
          method: 'POST',
          path: 'issues/38/comments',
          body: { body: 'Done.\n\n<!-- run-my-day-harness -->' },
        },
      ]);
    });
  });

  describe('when the text of a comment is unclear', () => {
    it('posts nothing, and gives the reason', async () => {
      const { github, fake } = await connectWithAnswers({});
      const path = await writeBodyFile('Unclear.');
      const commentArgs = ['comments', 'add', '38', '--body-file', path];

      const adding = runCommand(github, commentArgs, text =>
        Promise.resolve(`Write "${text}" again`)
      );

      await expect(adding).rejects.toThrow('Write "Unclear." again');
      expect(listChanges(fake)).toEqual([]);
    });
  });

  describe('when a comment of the developer account is changed', () => {
    it('replaces its text', async () => {
      const { github, fake } = await connectWithAnswers({
        'issues/comments/7': makeComment(7, 'Old'),
      });
      const path = await writeBodyFile('New');

      await runCommand(github, ['comments', 'edit', '7', '--body-file', path]);

      expect(listChanges(fake)).toEqual([
        {
          method: 'PATCH',
          path: 'issues/comments/7',
          body: { body: 'New\n\n<!-- run-my-day-harness -->' },
        },
      ]);
    });
  });

  describe('when the comment belongs to another account', () => {
    it('leaves it as it is', async () => {
      const { github, fake } = await connectWithAnswers({
        'issues/comments/7': makeComment(7, 'Old', 'visitor'),
      });
      const path = await writeBodyFile('New');

      const editing = runCommand(github, ['comments', 'edit', '7', '--body-file', path]);

      await expect(editing).rejects.toThrow('Comment 7 belongs to another account');
      expect(listChanges(fake)).toEqual([]);
    });
  });

  describe('when a ticket has no working comment', () => {
    it('creates it with the section', async () => {
      const visitorComment = makeComment(6, '# Working comment\n\nNot ours.', 'visitor');
      const { github, fake } = await connectWithAnswers({ 'issues/38/comments': [visitorComment] });
      const path = await writeBodyFile('- One answer.');
      const section = ['--section', 'Answers', '--body-file', path];

      const output = await runCommand(github, ['working-comment', 'set', '38', ...section]);

      expect(output).toBe('Saved "Answers" of #38: https://github.com/o/r/new-reply');
      expect(listChanges(fake)).toEqual([
        {
          method: 'POST',
          path: 'issues/38/comments',
          body: {
            body: '# Working comment\n\n## Answers\n\n- One answer.\n\n<!-- run-my-day-harness -->',
          },
        },
      ]);
    });

    it('says so when it is read', async () => {
      const { github } = await connectWithAnswers({});

      const showing = runCommand(github, ['working-comment', 'show', '38']);

      await expect(showing).rejects.toThrow('#38 has no working comment');
    });
  });

  describe('when the text of a section holds another section', () => {
    it('saves nothing, and names the heading', async () => {
      const { github, fake } = await connectWithAnswers({});
      const path = await writeBodyFile('Intro\n\n## Build\n\n1. One');
      const section = ['--section', 'Plan', '--body-file', path];

      const saving = runCommand(github, ['working-comment', 'set', '38', ...section]);

      await expect(saving).rejects.toThrow(
        'The text has another section, "## Build", so nothing was saved. ' +
          'Start the headings inside a section with ###'
      );
      expect(fake.requests).toEqual([]);
    });
  });

  describe('when a ticket has a working comment', () => {
    it('adds text to one section and keeps the others', async () => {
      const text = '# Working comment\n\n## Answers\n\n- First.\n\n## Plan\n\nThe plan.';
      const comment = makeComment(7, `${text}\n\n<!-- run-my-day-harness -->`);
      const { github, fake } = await connectWithAnswers({
        'issues/38/comments': [comment],
        'issues/comments/7': comment,
      });
      const path = await writeBodyFile('- Second.');
      const section = ['--section', 'Answers', '--body-file', path];

      await runCommand(github, ['working-comment', 'add', '38', ...section]);

      expect(listChanges(fake)).toEqual([
        {
          method: 'PATCH',
          path: 'issues/comments/7',
          body: {
            body: [
              '# Working comment',
              '## Answers\n\n- First.\n- Second.',
              '## Plan\n\nThe plan.',
              '<!-- run-my-day-harness -->',
            ].join('\n\n'),
          },
        },
      ]);
    });

    it('shows one section, and names the sections when the wanted one is missing', async () => {
      const comment = makeComment(7, '# Working comment\n\n## Answers\n\nA\n\n## Plan\n\nP');
      const { github } = await connectWithAnswers({ 'issues/38/comments': [comment] });
      const showArgs = ['working-comment', 'show', '38', '--section'];

      const plan = await runCommand(github, [...showArgs, 'Plan']);

      expect(plan).toBe('## Plan\n\nP');
      await expect(runCommand(github, [...showArgs, 'Findings'])).rejects.toThrow(
        'The working comment of #38 has no section "Findings". ' +
          'It has these sections:\nAnswers\nPlan'
      );
    });
  });
});

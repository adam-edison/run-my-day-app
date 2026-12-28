import { describe, expect, it } from 'vitest';

import {
  addToSection,
  listSectionNames,
  readSection,
  replaceSection,
} from '../../github/working-comment.domain';

describe('the sections of a working comment', () => {
  describe('when the comment is empty', () => {
    it('starts the comment with its title', () => {
      const comment = replaceSection('', 'Answers', '- One answer.');

      expect(comment).toBe('# Working comment\n\n## Answers\n\n- One answer.');
    });
  });

  describe('when a section is missing', () => {
    it('puts it in its place among the others', () => {
      const comment = '# Working comment\n\n## Answers\n\nA\n\n## Build finished\n\nB';

      const changed = replaceSection(comment, 'Plan', 'The plan.');

      expect(listSectionNames(changed)).toEqual(['Answers', 'Plan', 'Build finished']);
    });

    it('puts the assumptions between the answers and the plan', () => {
      const comment = '# Working comment\n\n## Answers\n\nA\n\n## Plan\n\nP';

      const changed = replaceSection(comment, 'Assumptions', '1. One assumption.');

      expect(listSectionNames(changed)).toEqual(['Answers', 'Assumptions', 'Plan']);
    });

    it('puts a section with an unknown name at the end', () => {
      const comment = '# Working comment\n\n## Answers\n\nA\n\n## Findings\n\nF';

      const changed = replaceSection(comment, 'Trial', 'It works.');

      expect(listSectionNames(changed)).toEqual(['Answers', 'Findings', 'Trial']);
    });
  });

  describe('when the plan is confirmed', () => {
    it('replaces the "Plan" section', () => {
      const comment = '# Working comment\n\n## Plan\n\nOld.\n\n## Findings\n\nF';

      const changed = replaceSection(comment, 'Confirmed plan', 'New.');

      expect(changed).toBe('# Working comment\n\n## Confirmed plan\n\nNew.\n\n## Findings\n\nF');
    });
  });

  describe('when the text of the plan is saved as the confirmed plan', () => {
    it('gives the section its new name', () => {
      const comment = '# Working comment\n\n## Plan\n\nThe plan.';

      const changed = replaceSection(comment, 'Confirmed plan', '## Plan\n\nThe plan.');

      expect(changed).toBe('# Working comment\n\n## Confirmed plan\n\nThe plan.');
    });

    it('keeps that name when text is added to the plan', () => {
      const comment = '# Working comment\n\n## Confirmed plan\n\nThe plan.';

      const changed = addToSection(comment, 'Plan', 'More.');

      expect(changed).toBe('# Working comment\n\n## Confirmed plan\n\nThe plan.\n\nMore.');
    });
  });

  describe('when the text starts with its own heading', () => {
    it('keeps that heading, and finds the section by its short name', () => {
      const text = '## Hand test for #38: Scan folders\n\n### 1. Scan\n\nSteps:';

      const comment = replaceSection('', 'Hand test', text);

      expect(comment).toBe(`# Working comment\n\n${text}`);
      expect(readSection(comment, 'hand test')).toBe(text);
    });
  });

  describe('when another section has an unknown name', () => {
    it('leaves it where it is', () => {
      const comment = '# Working comment\n\n## Plan\n\nP\n\n## Trial\n\nT\n\n## Findings\n\nF';

      const changed = replaceSection(comment, 'Build finished', 'B');

      expect(listSectionNames(changed)).toEqual(['Plan', 'Trial', 'Build finished', 'Findings']);
      expect(readSection(changed, 'Trial')).toBe('## Trial\n\nT');
    });
  });

  describe('when a code block holds a line like a heading', () => {
    it('does not start a section there', () => {
      const plan = 'Example:\n\n```markdown\n## Findings\n```\n\nEnd.';
      const comment = `# Working comment\n\n## Plan\n\n${plan}\n\n## Findings\n\nF`;

      expect(listSectionNames(comment)).toEqual(['Plan', 'Findings']);
      expect(readSection(comment, 'Plan')).toBe(`## Plan\n\n${plan}`);
    });

    it('ends a block of four marks only at four marks', () => {
      const plan = '````\n```\n## Findings\n```\n````';
      const comment = `# Working comment\n\n## Plan\n\n${plan}`;

      expect(listSectionNames(comment)).toEqual(['Plan']);
    });
  });

  describe('when text is added to a section', () => {
    it('continues its list', () => {
      const comment = '# Working comment\n\n## Answers\n\n- First.\n  More.';

      const changed = addToSection(comment, 'Answers', '- Second.');

      expect(changed).toBe('# Working comment\n\n## Answers\n\n- First.\n  More.\n- Second.');
    });

    it('starts a new paragraph after other text', () => {
      const comment = '# Working comment\n\n## Findings\n\nOne finding.';

      const changed = addToSection(comment, 'Findings', 'Another finding.');

      expect(changed).toBe('# Working comment\n\n## Findings\n\nOne finding.\n\nAnother finding.');
    });

    it('keeps the heading of the section', () => {
      const comment = '# Working comment\n\n## Automated steps for #38: Scan\n\n1. Open.';

      const changed = addToSection(comment, 'Automated steps', '2. Close.');

      expect(changed).toContain('## Automated steps for #38: Scan\n\n1. Open.\n\n2. Close.');
    });

    it('creates a section that is missing', () => {
      const changed = addToSection('# Working comment', 'Answers', '- First.');

      expect(changed).toBe('# Working comment\n\n## Answers\n\n- First.');
    });
  });

  describe('when the comment ends with the hidden line', () => {
    it('leaves that line out of the last section', () => {
      const comment = '# Working comment\n\n## Findings\n\nF\n\n<!-- run-my-day-harness -->';

      expect(readSection(comment, 'Findings')).toBe('## Findings\n\nF');
    });
  });
});

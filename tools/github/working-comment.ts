import { addComment, editComment, listComments } from './comments';
import type { GitHub } from './github-client';
import type { Comment } from './github.domain';
import { GitHubError } from './github.error';
import { removeOwnPostMarker } from './own-post.domain';
import {
  addToSection,
  findExtraHeading,
  listSectionNames,
  readSection,
  replaceSection,
  WORKING_COMMENT_TITLE,
} from './working-comment.domain';

export interface SectionChange {
  section: string;
  text: string;
  isAddition: boolean;
}

export async function readWorkingComment(
  github: GitHub,
  number: number,
  section: string | undefined
): Promise<string> {
  const comment = await findWorkingComment(github, number);

  if (comment === undefined) {
    throw new GitHubError(`#${number} has no working comment`);
  }

  if (section === undefined) {
    return removeOwnPostMarker(comment.body);
  }

  const text = readSection(comment.body, section);

  if (text === undefined) {
    const names = listSectionNames(comment.body).join('\n');
    const problem = `The working comment of #${number} has no section "${section}"`;
    throw new GitHubError(`${problem}. It has these sections:\n${names}`);
  }

  return text;
}

export async function changeWorkingComment(
  github: GitHub,
  number: number,
  { section, text, isAddition }: SectionChange
): Promise<string> {
  const extraHeading = findExtraHeading(section, text);

  if (extraHeading !== undefined) {
    const problem = `The text has another section, "## ${extraHeading}", so nothing was saved`;
    throw new GitHubError(`${problem}. Start the headings inside a section with ###`);
  }

  const comment = await findWorkingComment(github, number);
  const change = isAddition ? addToSection : replaceSection;
  const body = change(comment?.body ?? '', section, text);
  const saved =
    comment === undefined
      ? await addComment(github, number, body)
      : await editComment(github, comment.id, body);
  return saved.url;
}

async function findWorkingComment(github: GitHub, number: number): Promise<Comment | undefined> {
  const { developerAccount } = github.settings;
  const comments = await listComments(github, number);
  return comments.find(
    ({ author, body }) => author === developerAccount && body.startsWith(WORKING_COMMENT_TITLE)
  );
}

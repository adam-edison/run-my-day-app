import { FULL_PAGE, type GitHub } from './github-client';
import type { Ticket } from './github.domain';
import { explainMissing, GitHubError } from './github.error';
import { listLabels, listMilestones } from './repository';

export interface NewTicket {
  title: string;
  body: string;
  milestone: string | undefined;
  labels: string[];
}

export interface TicketChanges {
  title?: string | undefined;
  body?: string | undefined;
  milestone?: string | null | undefined;
  addedLabels: string[];
  removedLabels: string[];
}

export type CloseReason = 'completed' | 'not_planned';

interface IssueAnswer {
  id: number | bigint;
  number: number;
  user: { login: string } | null;
  title: string;
  state: string;
  milestone: { title: string } | null;
  labels: (string | { name?: string })[];
  html_url: string;
  body?: string | null;
}

export async function readTicket(github: GitHub, number: number): Promise<Ticket> {
  const { octokit, settings } = github;
  const { data } = await explainMissing(
    `ticket #${number}`,
    octokit.rest.issues.get({ ...settings.repository, issue_number: number })
  );
  return toTicket(data);
}

export async function searchTickets(github: GitHub, text: string): Promise<Ticket[]> {
  const { octokit, settings } = github;
  const { owner, repo } = settings.repository;
  const items = await octokit.paginate(octokit.rest.search.issuesAndPullRequests, {
    ...FULL_PAGE,
    q: `${text} repo:${owner}/${repo} is:issue`,
  });
  return items.map(toTicket);
}

export async function listDeveloperTickets({ octokit, settings }: GitHub): Promise<Ticket[]> {
  const items = await octokit.paginate(octokit.rest.issues.listForRepo, {
    ...settings.repository,
    ...FULL_PAGE,
    creator: settings.developerAccount,
    state: 'all',
  });
  return items.filter(item => item.pull_request === undefined).map(toTicket);
}

export async function createTicket(github: GitHub, ticket: NewTicket): Promise<Ticket> {
  const { octokit, settings } = github;
  const { title, body, labels } = ticket;
  await checkLabels(github, labels);
  const milestone =
    ticket.milestone === undefined ? {} : await readMilestoneChange(github, ticket.milestone);
  const { data } = await octokit.rest.issues.create({
    ...settings.repository,
    ...milestone,
    title,
    body,
    labels,
  });
  return toTicket(data);
}

export async function editTicket(
  github: GitHub,
  number: number,
  changes: TicketChanges
): Promise<Ticket> {
  const { octokit, settings } = github;
  const { title, body, milestone, addedLabels, removedLabels } = changes;
  await checkLabels(github, addedLabels);
  const before = await readTicket(github, number);
  const keptLabels = before.labels.filter(label => !removedLabels.includes(label));
  const { data } = await octokit.rest.issues.update({
    ...settings.repository,
    issue_number: number,
    ...(title === undefined ? {} : { title }),
    ...(body === undefined ? {} : { body }),
    ...(milestone === undefined ? {} : await readMilestoneChange(github, milestone)),
    ...(addedLabels.length + removedLabels.length === 0
      ? {}
      : { labels: [...new Set([...keptLabels, ...addedLabels])] }),
  });
  return toTicket(data);
}

export async function closeTicket(
  { octokit, settings }: GitHub,
  number: number,
  reason: CloseReason
): Promise<Ticket> {
  const { data } = await explainMissing(
    `ticket #${number}`,
    octokit.rest.issues.update({
      ...settings.repository,
      issue_number: number,
      state: 'closed',
      state_reason: reason,
    })
  );
  return toTicket(data);
}

export async function reopenTicket({ octokit, settings }: GitHub, number: number): Promise<Ticket> {
  const { data } = await explainMissing(
    `ticket #${number}`,
    octokit.rest.issues.update({ ...settings.repository, issue_number: number, state: 'open' })
  );
  return toTicket(data);
}

export function toTicket(issue: IssueAnswer): Ticket {
  const labels = issue.labels.map(label => (typeof label === 'string' ? label : label.name));
  return {
    id: Number(issue.id),
    number: issue.number,
    author: issue.user?.login ?? '',
    title: issue.title,
    isOpen: issue.state === 'open',
    milestone: issue.milestone?.title ?? null,
    labels: labels.filter(label => label !== undefined),
    url: issue.html_url,
    body: issue.body ?? '',
  };
}

async function readMilestoneChange(
  github: GitHub,
  title: string | null
): Promise<{ milestone: number | null }> {
  if (title === null) {
    return { milestone: null };
  }

  const milestones = await listMilestones(github);
  const milestone = milestones.find(listed => listed.title === title);

  if (milestone === undefined) {
    const titles = milestones.map(listed => listed.title).join(', ');
    throw new GitHubError(`"${title}" is not an open milestone. Use one of these: ${titles}`);
  }

  return { milestone: milestone.number };
}

async function checkLabels(github: GitHub, labels: string[]): Promise<void> {
  if (labels.length === 0) {
    return;
  }

  const listed = await listLabels(github);
  const names = new Set(listed.map(label => label.name));
  const unknown = labels.filter(label => !names.has(label));

  if (unknown.length > 0) {
    throw new GitHubError(`GitHub has no label named "${unknown.join('", "')}"`);
  }
}

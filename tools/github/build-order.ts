import { askGraphql, FULL_PAGE, type GitHub } from './github-client';
import type { ProjectTicket } from './github.domain';
import { GitHubError } from './github.error';
import { isRecord } from './settings-value';

const OPEN_TICKETS = 'is:issue is:open';
const EVERY_TICKET = 'is:issue';
const MOVE_ITEM = `
  mutation($project: ID!, $item: ID!, $after: ID) {
    updateProjectV2ItemPosition(input: { projectId: $project, itemId: $item, afterId: $after }) {
      clientMutationId
    }
  }
`;

interface ProjectItem {
  id: number;
  node_id?: string;
  content?: Record<string, unknown> | null;
  fields?: Record<string, unknown>[];
}

export async function listOpenProjectTickets(github: GitHub): Promise<ProjectTicket[]> {
  return listTickets(github, OPEN_TICKETS);
}

export async function listProjectTickets(github: GitHub): Promise<ProjectTicket[]> {
  return listTickets(github, EVERY_TICKET);
}

export async function requireProjectTicket(github: GitHub, number: number): Promise<ProjectTicket> {
  const ticket = await findProjectTicket(github, number);

  if (ticket === undefined) {
    throw new GitHubError(`#${number} is not in the build order`);
  }

  return ticket;
}

export async function addToBuildOrder(
  github: GitHub,
  ticketId: number
): Promise<{ itemId: number; itemNodeId: string }> {
  const { data } = await github.octokit.rest.projects.addItemForUser({
    ...toProjectPath(github),
    type: 'Issue',
    id: ticketId,
  });
  return { itemId: data.id, itemNodeId: String(data.node_id) };
}

export function requireStatusOption({ settings }: GitHub, status: string): string {
  const { statusOptionIds } = settings.buildOrderProject;
  const optionId = statusOptionIds[status];

  if (optionId === undefined) {
    const names = Object.keys(statusOptionIds).join(', ');
    throw new GitHubError(`"${status}" is not a status. Use one of these: ${names}`);
  }

  return optionId;
}

export async function setTicketStatus(
  github: GitHub,
  itemId: number,
  status: string
): Promise<void> {
  const { statusFieldId } = github.settings.buildOrderProject;
  const optionId = requireStatusOption(github, status);
  await github.octokit.rest.projects.updateItemForUser({
    ...toProjectPath(github),
    item_id: itemId,
    fields: [{ id: statusFieldId, value: optionId }],
  });
}

export async function moveInBuildOrder(
  github: GitHub,
  itemNodeId: string,
  afterNodeId: string | null
): Promise<void> {
  const project = github.settings.buildOrderProject.nodeId;
  await askGraphql(github, MOVE_ITEM, { project, item: itemNodeId, after: afterNodeId });
}

async function findProjectTicket(
  github: GitHub,
  number: number
): Promise<ProjectTicket | undefined> {
  const openTickets = await listOpenProjectTickets(github);
  const openTicket = openTickets.find(ticket => ticket.number === number);

  if (openTicket !== undefined) {
    return openTicket;
  }

  const everyTicket = await listProjectTickets(github);
  return everyTicket.find(ticket => ticket.number === number);
}

async function listTickets(github: GitHub, query: string): Promise<ProjectTicket[]> {
  const { octokit, settings } = github;
  const { statusFieldId } = settings.buildOrderProject;
  const items = await octokit.paginate(octokit.rest.projects.listItemsForUser, {
    ...toProjectPath(github),
    ...FULL_PAGE,
    q: query,
    fields: String(statusFieldId),
  });
  const issues = items.filter(item => item.content_type === 'Issue');
  return issues.map(item => toTicket(item, statusFieldId));
}

function toProjectPath({ settings }: GitHub): { username: string; project_number: number } {
  const { owner, number } = settings.buildOrderProject;
  return { username: owner, project_number: number };
}

function toTicket(item: ProjectItem, statusFieldId: number): ProjectTicket {
  const content = toRecord(item.content);
  const { title: milestoneTitle, state: milestoneState } = toRecord(content.milestone);
  const { login } = toRecord(content.user);
  const labels = Array.isArray(content.labels) ? (content.labels as unknown[]) : [];
  const labelNames = labels.map(label => toRecord(label).name);
  return {
    itemId: item.id,
    itemNodeId: String(item.node_id),
    number: Number(content.number),
    author: typeof login === 'string' ? login : '',
    title: String(content.title ?? ''),
    isOpen: content.state !== 'closed',
    status: readStatus(item, statusFieldId),
    milestone: typeof milestoneTitle === 'string' && milestoneTitle !== '' ? milestoneTitle : null,
    isMilestoneOpen: milestoneState === 'open',
    labels: labelNames.filter(name => typeof name === 'string'),
    openBlockers: Number(toRecord(content.issue_dependencies_summary).blocked_by ?? 0),
  };
}

function readStatus(item: ProjectItem, statusFieldId: number): string {
  const statusField = item.fields?.find(field => field.id === statusFieldId);
  const option = toRecord(statusField?.value);
  const name = toRecord(option.name).raw;
  return typeof name === 'string' ? name : '';
}

function toRecord(value: unknown): Record<string, unknown> {
  return isRecord(value) ? value : {};
}

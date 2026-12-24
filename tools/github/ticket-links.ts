import { FULL_PAGE, type GitHub } from './github-client';
import type { Ticket } from './github.domain';
import { explainMissing } from './github.error';
import { readTicket, toTicket } from './tickets';

export interface Blockers {
  blockedBy: Ticket[];
  blocks: Ticket[];
}

export async function listSubTickets(github: GitHub, number: number): Promise<Ticket[]> {
  const { octokit } = github;
  const subTickets = await explainMissing(
    `ticket #${number}`,
    octokit.paginate(octokit.rest.issues.listSubIssues, toListPath(github, number))
  );
  return subTickets.map(toTicket);
}

export async function addSubTicket(github: GitHub, parent: number, child: number): Promise<void> {
  const { octokit } = github;
  const { id } = await readTicket(github, child);
  const path = toPath(github, parent);
  const request = octokit.rest.issues.addSubIssue({ ...path, sub_issue_id: id });
  await explainMissing(`ticket #${parent}`, request);
}

export async function removeSubTicket(
  github: GitHub,
  parent: number,
  child: number
): Promise<void> {
  const { octokit } = github;
  const { id } = await readTicket(github, child);
  const path = toPath(github, parent);
  const request = octokit.rest.issues.removeSubIssue({ ...path, sub_issue_id: id });
  await explainMissing(`sub-ticket #${child} on ticket #${parent}`, request);
}

export async function readBlockers(github: GitHub, number: number): Promise<Blockers> {
  const { octokit } = github;
  const { listDependenciesBlockedBy, listDependenciesBlocking } = octokit.rest.issues;
  const path = toListPath(github, number);
  const blockedBy = await explainMissing(
    `ticket #${number}`,
    octokit.paginate(listDependenciesBlockedBy, path)
  );
  const blocks = await octokit.paginate(listDependenciesBlocking, path);
  return { blockedBy: blockedBy.map(toTicket), blocks: blocks.map(toTicket) };
}

export async function addBlocker(github: GitHub, number: number, blocker: number): Promise<void> {
  const { octokit } = github;
  const { id } = await readTicket(github, blocker);
  const path = toPath(github, number);
  const request = octokit.rest.issues.addBlockedByDependency({ ...path, issue_id: id });
  await explainMissing(`ticket #${number}`, request);
}

export async function removeBlocker(
  github: GitHub,
  number: number,
  blocker: number
): Promise<void> {
  const { octokit } = github;
  const { id } = await readTicket(github, blocker);
  const path = toPath(github, number);
  const request = octokit.rest.issues.removeDependencyBlockedBy({ ...path, issue_id: id });
  await explainMissing(`blocker #${blocker} on ticket #${number}`, request);
}

function toPath({ settings }: GitHub, number: number) {
  return { ...settings.repository, issue_number: number };
}

function toListPath(github: GitHub, number: number) {
  return { ...toPath(github, number), ...FULL_PAGE };
}

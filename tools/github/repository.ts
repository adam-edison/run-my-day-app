import { FULL_PAGE, type GitHub } from './github-client';

export interface Milestone {
  number: number;
  title: string;
  description: string;
  openTickets: number;
}

export interface Label {
  name: string;
  description: string;
}

export interface Release {
  tag: string;
  name: string;
  publishedAt: string | null;
}

export interface RequestLimit {
  name: string;
  remaining: number;
  limit: number;
  resetsAt: string;
}

const LISTED_LIMITS = ['core', 'graphql', 'search'] as const;
const LIMIT_NAMES = { core: 'REST', graphql: 'GraphQL', search: 'Search' };
const MILLISECONDS_PER_SECOND = 1000;

export async function listMilestones({ octokit, settings }: GitHub): Promise<Milestone[]> {
  const milestones = await octokit.paginate(octokit.rest.issues.listMilestones, {
    ...settings.repository,
    ...FULL_PAGE,
  });
  return milestones.map(milestone => ({
    number: milestone.number,
    title: milestone.title,
    description: milestone.description ?? '',
    openTickets: milestone.open_issues,
  }));
}

export async function createMilestone(
  { octokit, settings }: GitHub,
  title: string,
  description: string
): Promise<string> {
  const milestone = { ...settings.repository, title, description };
  const { data } = await octokit.rest.issues.createMilestone(milestone);
  return data.html_url;
}

export async function listLabels({ octokit, settings }: GitHub): Promise<Label[]> {
  const labels = await octokit.paginate(octokit.rest.issues.listLabelsForRepo, {
    ...settings.repository,
    ...FULL_PAGE,
  });
  return labels.map(({ name, description }) => ({ name, description: description ?? '' }));
}

export async function createLabel(
  { octokit, settings }: GitHub,
  label: Label & { color: string }
): Promise<void> {
  await octokit.rest.issues.createLabel({ ...settings.repository, ...label });
}

export async function listBranches({ octokit, settings }: GitHub): Promise<string[]> {
  const branches = await octokit.paginate(octokit.rest.repos.listBranches, {
    ...settings.repository,
    ...FULL_PAGE,
  });
  return branches.map(branch => branch.name);
}

export async function readDefaultBranch({ octokit, settings }: GitHub): Promise<string> {
  const { data } = await octokit.rest.repos.get({ ...settings.repository });
  return data.default_branch;
}

export async function listReleases({ octokit, settings }: GitHub): Promise<Release[]> {
  const releases = await octokit.paginate(octokit.rest.repos.listReleases, {
    ...settings.repository,
    ...FULL_PAGE,
  });
  return releases.map(release => ({
    tag: release.tag_name,
    name: release.name ?? '',
    publishedAt: release.published_at,
  }));
}

export async function readRequestLimits({ octokit }: GitHub): Promise<RequestLimit[]> {
  const { data } = await octokit.rest.rateLimit.get();
  return LISTED_LIMITS.flatMap(key => {
    const limit = data.resources[key];

    if (limit === undefined) {
      return [];
    }

    const resetsAt = new Date(limit.reset * MILLISECONDS_PER_SECOND).toISOString();
    return [{ name: LIMIT_NAMES[key], remaining: limit.remaining, limit: limit.limit, resetsAt }];
  });
}

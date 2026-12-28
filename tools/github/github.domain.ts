export const TODO = 'Todo';
export const IN_PROGRESS = 'In Progress';

interface GitHubRepository {
  owner: string;
  repo: string;
}

export interface BuildOrderProject {
  owner: string;
  number: number;
  nodeId: string;
  statusFieldId: number;
  statusOptionIds: Record<string, string>;
}

export interface GitHubSettings {
  developerAccount: string;
  repository: GitHubRepository;
  buildOrderProject: BuildOrderProject;
}

export interface ProjectTicket {
  itemId: number;
  itemNodeId: string;
  number: number;
  author: string;
  title: string;
  isOpen: boolean;
  status: string;
  milestone: string | null;
  isMilestoneOpen: boolean;
  labels: string[];
  openBlockers: number;
}

export interface Ticket {
  id: number;
  number: number;
  author: string;
  title: string;
  isOpen: boolean;
  milestone: string | null;
  labels: string[];
  url: string;
  body: string;
}

export interface Comment {
  id: number;
  author: string;
  postedAt: string;
  url: string;
  body: string;
}

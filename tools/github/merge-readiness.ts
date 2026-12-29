import { askGraphql, type GitHub } from './github-client';

const LIST_OPEN_PULLS = `
  query($owner: String!, $repo: String!) {
    repository(owner: $owner, name: $repo) {
      pullRequests(states: OPEN, first: 100, orderBy: { field: UPDATED_AT, direction: DESC }) {
        nodes {
          number mergeable headRefOid
          commits(last: 1) { nodes { commit { statusCheckRollup { state } } } }
        }
      }
    }
  }
`;

export type MergeReadiness = 'ready' | 'checking' | 'conflict' | 'failed';

export interface PullReadiness {
  number: number;
  commit: string;
  readiness: MergeReadiness;
}

interface PullNode {
  number: number;
  mergeable: 'MERGEABLE' | 'CONFLICTING' | 'UNKNOWN';
  headRefOid: string;
  commits: { nodes: { commit: { statusCheckRollup: { state: string } | null } }[] };
}

interface PullsAnswer {
  repository: { pullRequests: { nodes: PullNode[] } };
}

export async function listPullReadiness(github: GitHub): Promise<PullReadiness[]> {
  const variables = { ...github.settings.repository };
  const answer = await askGraphql<PullsAnswer>(github, LIST_OPEN_PULLS, variables);
  return answer.repository.pullRequests.nodes.map(pull => ({
    number: pull.number,
    commit: pull.headRefOid,
    readiness: chooseReadiness(pull),
  }));
}

function chooseReadiness({ mergeable, commits }: PullNode): MergeReadiness {
  const checks = commits.nodes.at(-1)?.commit.statusCheckRollup?.state;

  if (mergeable === 'CONFLICTING') {
    return 'conflict';
  }

  if (checks === 'FAILURE' || checks === 'ERROR') {
    return 'failed';
  }

  return mergeable === 'MERGEABLE' && checks === 'SUCCESS' ? 'ready' : 'checking';
}

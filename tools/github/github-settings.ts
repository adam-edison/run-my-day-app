import { IN_PROGRESS, TODO, type BuildOrderProject, type GitHubSettings } from './github.domain';
import { parseSettings, readObject, readText, readWholeNumber } from './settings-value';

const REQUIRED_STATUSES = [TODO, IN_PROGRESS];

export function readGitHubSettings(path: string): GitHubSettings {
  const settings = parseSettings(path);
  const repository = readObject({ record: settings, key: 'repository', label: '', path });
  const repositoryValue = { record: repository, label: 'repository.', path };
  return {
    developerAccount: readText({ record: settings, key: 'developerAccount', label: '', path }),
    repository: {
      owner: readText({ ...repositoryValue, key: 'owner' }),
      repo: readText({ ...repositoryValue, key: 'name' }),
    },
    buildOrderProject: readProject(settings, path),
  };
}

function readProject(settings: Record<string, unknown>, path: string): BuildOrderProject {
  const project = readObject({ record: settings, key: 'buildOrderProject', label: '', path });
  const value = { record: project, label: 'buildOrderProject.', path };
  return {
    owner: readText({ ...value, key: 'owner' }),
    number: readWholeNumber({ ...value, key: 'number' }),
    nodeId: readText({ ...value, key: 'nodeId' }),
    statusFieldId: readWholeNumber({ ...value, key: 'statusFieldId' }),
    statusOptionIds: readStatusOptionIds(project, path),
  };
}

function readStatusOptionIds(
  project: Record<string, unknown>,
  path: string
): Record<string, string> {
  const label = 'buildOrderProject.';
  const record = readObject({ record: project, key: 'statusOptionIds', label, path });
  const names = new Set([...REQUIRED_STATUSES, ...Object.keys(record)]);
  const entries = [...names].map(name => {
    const id = readText({ record, key: name, label: `${label}statusOptionIds.`, path });
    return [name, id] as const;
  });
  return Object.fromEntries(entries);
}

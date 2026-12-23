import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const REPOSITORY_PREFIX = 'repos/{owner}/{repo}';
const TICKET_PATH = /^issues\/\d+$/;

const [, , stateFolder = '', , endpoint = '', ...apiArgs] = process.argv;
const statePath = join(stateFolder, 'github.json');
const state = existsSync(statePath)
  ? (JSON.parse(readFileSync(statePath, 'utf8')) as Record<string, unknown>)
  : {};
const path = toPath(endpoint);
const failingPaths = Array.isArray(state.failing) ? (state.failing as string[]) : [];

if (failingPaths.includes(path)) {
  process.stderr.write('HTTP 502: Bad Gateway\n');
  process.exit(1);
}

if (apiArgs.includes('POST')) {
  const body = (apiArgs.at(-1) ?? '').replace('body=', '');
  appendFileSync(join(stateFolder, 'github-replies.jsonl'), `${JSON.stringify({ path, body })}\n`);
  process.stdout.write(JSON.stringify({ html_url: 'https://github.com/o/r/new-reply' }));
  process.exit(0);
}

const answer = state[path] ?? chooseDefault(path);
const isSlurped = apiArgs.includes('--slurp');
process.stdout.write(JSON.stringify(isSlurped ? [answer] : answer));

function toPath(apiEndpoint: string): string {
  const withoutQuery = apiEndpoint.split('?')[0] ?? '';
  const withoutPrefix = withoutQuery.slice(REPOSITORY_PREFIX.length);
  return withoutPrefix.replace(/^\//, '');
}

function chooseDefault(apiPath: string): unknown {
  if (apiPath === '') {
    return { default_branch: 'main' };
  }

  if (TICKET_PATH.test(apiPath)) {
    return { state: 'open' };
  }

  if (apiPath.startsWith('compare/')) {
    return { commits: [] };
  }

  return [];
}

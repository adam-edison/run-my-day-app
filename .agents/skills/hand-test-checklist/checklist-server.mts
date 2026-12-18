import { execFileSync, spawn } from 'node:child_process';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { decisionSection, handleDecision } from './decisions.mts';
import { handleReply, repliesSection } from './replies.mts';
import { handleDesign } from './designs.mts';
import {
  PLACES,
  caseKey,
  casesToTest,
  isWaitingForDeveloper,
  escapeHtml,
  latestResult,
  listTickets,
  readCopies,
  readHandTest,
  readMergeQueue,
  readPasses,
  stepsFile,
  toCopyAddress,
  pageCases,
  type PageCase,
} from './hand-tests.mts';
import { routineSections } from './routine-sections.mts';
import { runRoutineSteps } from './routine-steps.mts';
import { realTools } from './routine-tools.mts';
import type { RoutinePullRequest } from './routine.mts';

const PORT = 3099;
const SCREENSHOTS_FOLDER = `${PLACES.resultsFolder}/screenshots`;
mkdirSync(SCREENSHOTS_FOLDER, { recursive: true });
mkdirSync(PLACES.passesFolder, { recursive: true });

interface PullRequest extends RoutinePullRequest {
  statusCheckRollup: CheckRun[];
  mergeable: string;
}

interface CheckRun {
  status?: string;
  conclusion?: string;
  state?: string;
}

type CheckState = 'passing' | 'running' | 'failing';

function formatText(text: string): string {
  return escapeHtml(text)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/"([^"]+)"/g, '<q>$1</q>')
    .replace(/(https?:\/\/[^\s,)]+)/g, '<a href="$1" target="_blank">$1</a>')
    .replace(/\[assumption\]/g, '<span class="assumption">assumption</span>');
}

const STYLE = readFileSync(new URL('./checklist.css', import.meta.url), 'utf8');
const SCRIPT = readFileSync(new URL('./checklist.js', import.meta.url), 'utf8');

function recordPasses(ticket: string, results: ResultEntry[]) {
  const passes = readPasses(PLACES, ticket);
  const cases = readHandTest(PLACES, ticket).cases;
  for (const entry of results) {
    const testCase = cases[Number(entry.step) - 1];
    if (!testCase) continue;
    const key = caseKey(testCase);
    if (entry.result === 'passed') passes[key] ??= new Date().toISOString();
    if (entry.result === 'failed') delete passes[key];
  }
  writeFileSync(`${PLACES.passesFolder}/${ticket}.json`, JSON.stringify(passes, null, 2));
}

function earlierPassNote(passedAt: string | undefined, hasEarlierPasses: boolean): string {
  if (passedAt) {
    const date = new Date(passedAt).toLocaleString('en-US', { month: 'short', day: 'numeric' });
    return `<p class="earlier">Passed on ${date}, and unchanged since. No need to test it again.</p>`;
  }
  return hasEarlierPasses ? '<p class="new-case">New or changed since your last test.</p>' : '';
}

function stepItem(step: string): string {
  const [text, ...code] = step.split('\n');
  if (code.length === 0) return `<li>${formatText(text)}</li>`;
  const block = `<pre><code>${escapeHtml(code.join('\n'))}</code></pre>`;
  return `<li>${formatText(text)}<div class="code-block">${block}<button class="copy" type="button">Copy</button></div></li>`;
}

function caseSection({ key, testCase }: PageCase, index: number, passes: Record<string, string>): string {
  const passedAt = passes[key];
  const note = earlierPassNote(passedAt, Object.keys(passes).length > 0);
  const passedAttribute = passedAt ? ' data-passed-earlier="true"' : '';
  const preconditions = testCase.preconditions
    ? `<h3>Preconditions</h3><p>${formatText(testCase.preconditions)}</p>`
    : '';
  const steps = testCase.steps.map(stepItem).join('');
  const expected = testCase.expected.map(line => `<li>${formatText(line)}</li>`).join('');
  return `<section data-case="${index + 1}"${passedAttribute}>
<h2>${index + 1}. ${formatText(testCase.title)}</h2>
${note}
${preconditions}
<h3>Steps</h3><ol class="steps">${steps}</ol>
<h3>Expected result</h3><ul class="expected">${expected}</ul>
<div class="buttons"><button class="pass" type="button">Passed</button><button class="fail" type="button">Failed</button></div>
<textarea placeholder="Actual result or notes. Paste a screenshot here."></textarea>
</section>`;
}

function readOpenPullRequests(): PullRequest[] {
  const fields = 'number,title,url,headRefName,headRefOid,statusCheckRollup,mergeable,isDraft';
  const listArguments = ['pr', 'list', '--state', 'open', '--limit', '200', '--json', fields];
  try {
    const output = execFileSync('gh', listArguments, { encoding: 'utf8' });
    return JSON.parse(output);
  } catch {
    return [];
  }
}

const FAILED_CONCLUSIONS = new Set([
  'FAILURE',
  'CANCELLED',
  'TIMED_OUT',
  'ACTION_REQUIRED',
  'ERROR',
]);

function checkState(pullRequest: PullRequest): CheckState {
  const checks = pullRequest.statusCheckRollup ?? [];
  const isFailed = (check: CheckRun) =>
    FAILED_CONCLUSIONS.has(check.conclusion ?? '') || FAILED_CONCLUSIONS.has(check.state ?? '');
  const isRunning = (check: CheckRun) =>
    (check.status !== undefined && check.status !== 'COMPLETED') || check.state === 'PENDING';
  if (checks.some(isFailed)) return 'failing';
  if (checks.some(isRunning)) return 'running';
  return 'passing';
}

const CHECK_LABELS: Record<CheckState, string> = {
  passing: '',
  running: '<div class="checks-running">Checks running</div>',
  failing: '<div class="checks-failing">Checks failing. Don\'t merge yet; it is being fixed.</div>',
};

const CONFLICT_TEXT = "Merge conflicts with main. Don't merge yet; it is being fixed.";
const CONFLICT_LABEL = `<div class="checks-failing">${CONFLICT_TEXT}</div>`;

const reportedFailures = new Set<string>();
const reportedConflicts = new Set<string>();

function reportOnce(reported: Set<string>, key: string, line: string) {
  if (reported.has(key)) return;
  reported.add(key);
  console.log(line);
}

function reportFailingChecks() {
  const queued = new Set(readMergeQueue(PLACES).map(entry => entry.number));
  for (const pullRequest of readOpenPullRequests()) {
    const key = `${pullRequest.number}-${pullRequest.headRefOid}`;
    if (queued.has(pullRequest.number) && checkState(pullRequest) === 'failing') {
      reportOnce(reportedFailures, key, `CHECKS FAILED ${pullRequest.number}`);
    }
    if (!pullRequest.isDraft && pullRequest.mergeable === 'CONFLICTING') {
      reportOnce(reportedConflicts, key, `CONFLICTS ${pullRequest.number}`);
    }
  }
}

function readCriticalTickets(): Set<string> {
  const filter = ['--label', 'critical', '--json', 'number', '--jq', '.[].number'];
  const listArguments = ['issue', 'list', ...filter];
  try {
    const output = execFileSync('gh', listArguments, { encoding: 'utf8' });
    return new Set(output.split('\n').filter(Boolean));
  } catch {
    return new Set();
  }
}

function pullRequestLinks(ticket: string, pullRequests: PullRequest[]): string {
  const links = pullRequests
    .filter(pullRequest => pullRequest.headRefName.startsWith(`${ticket}-`))
    .sort((first, second) => first.number - second.number)
    .map(pullRequest => `<a href="${pullRequest.url}" target="_blank">#${pullRequest.number}</a>`);
  return links.length ? `<div>Pull requests: ${links.join(', ')}</div>` : '';
}

function mergeSection(pullRequests: PullRequest[]): string {
  const open = new Map(pullRequests.map(pullRequest => [pullRequest.number, pullRequest]));
  const rows = readMergeQueue(PLACES)
    .filter(entry => open.has(entry.number))
    .map(entry => {
      const pullRequest = open.get(entry.number) as PullRequest;
      const link = `<a href="${pullRequest.url}" target="_blank"><b>#${entry.number}</b> ${escapeHtml(pullRequest.title)}</a>`;
      const isConflicting = pullRequest.mergeable === 'CONFLICTING';
      const checks = isConflicting ? CONFLICT_LABEL : CHECK_LABELS[checkState(pullRequest)];
      return `<li>${link}<div>${escapeHtml(entry.reason)}</div>${checks}</li>`;
    });
  const nothing = '<p>Nothing to merge.</p>';
  const list = rows.length ? `<ol class="index">${rows.join('\n')}</ol>` : nothing;
  return `<h1>Ready to merge, in this order</h1>${list}`;
}

function stepsChangedAt(ticket: string): number {
  return statSync(stepsFile(PLACES, ticket)).mtimeMs;
}

function submittedAt(ticket: string): number | undefined {
  const latest = latestResult(PLACES, ticket);
  return latest ? statSync(latest).mtimeMs : undefined;
}

function countResults(report: string, caseCount: number) {
  const passed = report.match(/^\d+\. passed$/gm)?.length ?? 0;
  const failed = report.match(/^\d+\. failed$/gm)?.length ?? 0;
  return { passed, failed, unchecked: Math.max(caseCount - passed - failed, 0) };
}

function isWaiting(ticket: string): boolean {
  return isWaitingForDeveloper({
    casesToTest: casesToTest(PLACES, ticket),
    stepsChangedAt: stepsChangedAt(ticket),
    submittedAt: submittedAt(ticket),
  });
}

function lastSubmission(ticket: string, caseCount: number): string {
  const latest = latestResult(PLACES, ticket);
  if (!latest) return 'Not submitted yet';
  const submittedAt = new Date(statSync(latest).mtimeMs);
  const report = readFileSync(latest, 'utf8');
  const { passed, failed, unchecked } = countResults(report, caseCount);
  const counts = `<span class="passed-count">${passed} passed</span> · <span class="failed-count">${failed} failed</span> · ${unchecked} not checked`;
  return `Last submitted ${readableTime(submittedAt)}: ${counts}`;
}

function lastRevision(ticket: string): string {
  return `Steps revised ${readableTime(new Date(stepsChangedAt(ticket)))}`;
}

function readableTime(date: Date): string {
  const dateFormat: Intl.DateTimeFormatOptions = {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  };
  return `${date.toLocaleString('en-US', dateFormat)} (${timeAgo(date)})`;
}

function timeAgo(date: Date): string {
  const minutes = Math.round((Date.now() - date.getTime()) / 60000);
  const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  if (minutes < 60) return relative.format(-minutes, 'minute');
  const hours = Math.round(minutes / 60);
  if (hours < 24) return relative.format(-hours, 'hour');
  return relative.format(-Math.round(hours / 24), 'day');
}

const NEW_TAB_TEXT =
  'Use a new browser tab, so DevTools settings from another test, such as Offline ' +
  'or a time zone override, do not apply here.';

function ticketPage(ticket: string): string {
  const handTest = readHandTest(PLACES, ticket);
  const address = readCopies(PLACES)[ticket] ?? '';
  const version = statSync(stepsFile(PLACES, ticket)).mtimeMs;
  const passes = readPasses(PLACES, ticket);
  const sections = pageCases(handTest.cases, address)
    .map((pageCase, index) => caseSection(pageCase, index, passes))
    .join('\n');
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>#${ticket} hand test</title><style>${STYLE}</style></head>
<body data-ticket="${ticket}" data-version="${version}"><main>
<p><a href="/">All hand tests</a></p>
${pullRequestLinks(ticket, readOpenPullRequests())}
<h1>#${ticket}: ${escapeHtml(handTest.title)}</h1>
<p class="revised">${lastRevision(ticket)}</p>
<p class="submitted">${lastSubmission(ticket, handTest.cases.length)}</p>
<div class="setup"><b>Before you start:</b> ${NEW_TAB_TEXT} ${formatText(toCopyAddress(handTest.preconditions, address) || `Open ${address} and sign in as hand-test@example.com with the password a-long-test-password.`)}</div>
${sections}</main>
<footer><span id="status"></span><button id="submit" type="button">Submit results</button></footer>
<script>${SCRIPT}</script></body></html>`;
}

function indexRow(ticket: string, address: string, pullRequests: PullRequest[]): string {
  const handTest = readHandTest(PLACES, ticket);
  const caseCount = handTest.cases.length;
  const link = `<a href="/${ticket}"><b>#${ticket}</b> ${escapeHtml(handTest.title)}</a>`;
  const toTest = casesToTest(PLACES, ticket);
  const plural = (count: number) => (count === 1 ? 'test case' : 'test cases');
  const toTestText =
    toTest === caseCount
      ? `${caseCount} ${plural(caseCount)}`
      : `${toTest} of ${caseCount} ${plural(caseCount)} to test`;
  const details = `<div>${toTestText} · ${address}</div>`;
  const revised = `<div class="revised">${lastRevision(ticket)}</div>`;
  const submitted = `<div class="submitted">${lastSubmission(ticket, caseCount)}</div>`;
  const pullRequestRow = pullRequestLinks(ticket, pullRequests);
  return `<li>${link}${details}${pullRequestRow}${revised}${submitted}</li>`;
}

async function indexPage(): Promise<string> {
  const copies = readCopies(PLACES);
  const pullRequests = readOpenPullRequests();
  const tickets = listTickets(PLACES);
  const critical = readCriticalTickets();
  const rank = (ticket: string) => (critical.has(ticket) ? 0 : 1);
  const waiting = tickets
    .filter(isWaiting)
    .sort((first, second) => rank(first) - rank(second) || stepsChangedAt(first) - stepsChangedAt(second));
  const submitted = tickets
    .filter(ticket => !isWaiting(ticket))
    .sort((first, second) => (submittedAt(second) ?? 0) - (submittedAt(first) ?? 0));
  const row = (ticket: string) => indexRow(ticket, copies[ticket], pullRequests);
  const rows = (list: string[]) => list.map(row).join('\n');
  const list = (tickets: string[]) => `<ol class="index">${rows(tickets)}</ol>`;
  const waitingList = waiting.length ? list(waiting) : '<p>Nothing waiting.</p>';
  const submittedList = submitted.length ? list(submitted) : '';
  const sections = await routineSections(routine, pullRequests);
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="refresh" content="30"><title>Hand tests</title><style>${STYLE}</style></head>
<body><main>${decisionSection()}${mergeSection(pullRequests)}<h1>Waiting for you</h1>${waitingList}<h1>Already submitted</h1>${submittedList}${repliesSection()}${sections.notes}${sections.notSetUp}${sections.leftovers}</main></body></html>`;
}

interface ResultEntry {
  step: string;
  result: string;
  notes: string;
  screenshots?: string[];
}

function resultLines(entry: ResultEntry): string {
  const notes = entry.notes ? `\n   Notes: ${entry.notes.replace(/\n/g, '\n   ')}` : '';
  const paths = (entry.screenshots ?? []).filter(isScreenshotName);
  const screenshots = paths.map(name => `\n   Screenshot: ${SCREENSHOTS_FOLDER}/${name}`).join('');
  return `${entry.step}. ${entry.result}${notes}${screenshots}`;
}

function isScreenshotName(fileName: string): boolean {
  return /^[\w-]+\.png$/.test(fileName);
}

function handleScreenshot(request: IncomingMessage, response: ServerResponse): boolean {
  const url = new URL(request.url ?? '/', 'http://localhost');
  if (request.method === 'POST' && url.pathname === '/screenshots') {
    const ticket = (url.searchParams.get('ticket') ?? 'unknown').replace(/\W/g, '');
    const fileName = `${ticket}-${Date.now()}-${randomUUID()}.png`;
    const chunks: Buffer[] = [];
    request.on('data', chunk => chunks.push(chunk));
    request.on('end', () => {
      writeFileSync(`${SCREENSHOTS_FOLDER}/${fileName}`, Buffer.concat(chunks));
      response.writeHead(200, { 'Content-Type': 'application/json' });
      response.end(JSON.stringify({ fileName }));
    });
    return true;
  }
  const nameMatch = url.pathname.match(/^\/screenshots\/([^/]+)$/);
  const fileName = nameMatch ? decodeURIComponent(nameMatch[1]) : '';
  if (!isScreenshotName(fileName)) return false;
  const path = `${SCREENSHOTS_FOLDER}/${fileName}`;
  if (request.method === 'DELETE') {
    rmSync(path, { force: true });
    response.writeHead(204).end();
    return true;
  }
  if (!existsSync(path)) return false;
  response.writeHead(200, { 'Content-Type': 'image/png' }).end(readFileSync(path));
  return true;
}

createServer(async (request, response) => {
  const path = request.url ?? '/';
  const resultMatch = path.match(/^\/results\/(\d+)$/);
  if (request.method === 'POST' && resultMatch) {
    let body = '';
    request.on('data', chunk => (body += chunk));
    request.on('end', () => {
      const ticket = resultMatch[1];
      const results: ResultEntry[] = JSON.parse(body);
      const lines = results.map(resultLines);
      recordPasses(ticket, results);
      const stamp = new Date().toISOString().replace(/[:.]/g, '-');
      const report = `# Hand test results for #${ticket}\n\n${lines.join('\n')}\n`;
      writeFileSync(`${PLACES.resultsFolder}/${ticket}-${stamp}.md`, report);
      console.log(`RESULTS ${ticket}`);
      response.writeHead(200).end('ok');
    });
    return;
  }
  if (handleScreenshot(request, response)) return;
  if (handleReply(request, response)) return;
  if (handleDecision(request, response, STYLE)) return;
  if (handleDesign(request, response)) return;
  const ticketMatch = path.match(/^\/(\d+)$/);
  try {
    const html = ticketMatch ? ticketPage(ticketMatch[1]) : await indexPage();
    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(html);
  } catch (error) {
    response.writeHead(404).end(String(error));
  }
}).listen(PORT, () => console.log(`CHECKLISTS READY http://localhost:${PORT}`));

setInterval(reportFailingChecks, 60_000);
reportFailingChecks();

const routine = {
  places: PLACES,
  tools: realTools(PLACES),
  reported: new Set<string>(),
  hasStartedDevServer: false,
};
let isRunning = false;

async function runEachMinute() {
  if (isRunning) return;
  isRunning = true;
  try {
    await runRoutineSteps(routine);
  } catch (error) {
    console.log(`AUTO FAILED: ${String(error).split('\n')[0]}`);
  }
  await updateCopies();
  isRunning = false;
}

function updateCopies(): Promise<void> {
  const script = new URL('./update-copies.mts', import.meta.url).pathname;
  const child = spawn(process.execPath, [...process.execArgv, script], { stdio: 'inherit' });
  return new Promise(done => child.on('close', () => done()));
}

setInterval(() => void runEachMinute(), 60_000);
void runEachMinute();

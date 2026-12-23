import { runOnComputer } from './computer-shell';
import {
  findLeftoverParts,
  HARNESS_LABEL,
  HTTPS_PORT_LABEL,
  readListedParts,
  writeListFormat,
  type ContainerPart,
  type PartKind,
} from './container-part.domain';
import type { Harness } from './harness.domain';
import { listSavedPlaces } from './place-store';
import { isRunning } from './running-programs';
import { quoteForShell, quoteWords } from './shell-text.domain';
import type { Computer } from './stream-place.domain';

const STOP_SECONDS = 5;
const LIST_COMMANDS: Record<PartKind, string> = {
  container: 'docker ps --all',
  network: 'docker network ls',
  volume: 'docker volume ls',
};

export async function removeLeftoverContainers(
  harness: Harness,
  computer: Computer
): Promise<number> {
  const places = listSavedPlaces(harness).filter(place => place.computer === computer);
  const appCopyIds = new Set(places.map(place => place.appCopyId));
  const parts = await listParts(harness, computer);
  const leftovers = findLeftoverParts(parts, { appCopyIds, isRunning });
  await removeParts(harness, computer, leftovers);
  return leftovers.filter(part => part.kind === 'container').length;
}

export async function stopContainers(harness: Harness, computer: Computer): Promise<void> {
  const parts = await listParts(harness, computer);
  const containers = parts.filter(part => part.kind === 'container');
  await removeParts(harness, computer, containers);
}

export function writeRemovalScript(harness: Harness, containerNames: string[]): string {
  const names = quoteWords(containerNames);
  const tailscale = quoteForShell(harness.containers.tailscalePath);
  const portFormat = quoteForShell(`{{index .Config.Labels "${HTTPS_PORT_LABEL}"}}`);
  return [
    `for port in $(docker inspect --format ${portFormat} ${names} 2>/dev/null || true); do`,
    `  ${tailscale} serve --https="$port" off >/dev/null 2>&1 || true`,
    'done',
    `docker stop --time ${STOP_SECONDS} ${names} >/dev/null 2>&1 || true`,
    `docker rm --force --volumes ${names} >/dev/null`,
  ].join('\n');
}

async function listParts(harness: Harness, computer: Computer): Promise<ContainerPart[]> {
  const filter = quoteForShell(`label=${HARNESS_LABEL}=${harness.repositoryFolder}`);
  const kinds = Object.keys(LIST_COMMANDS) as PartKind[];
  const commands = kinds.map(kind => {
    const format = quoteForShell(writeListFormat(kind));
    return `${LIST_COMMANDS[kind]} --filter ${filter} --format ${format}`;
  });
  const output = await runOnComputer(harness, computer, { script: commands.join('\n') });
  return readListedParts(output);
}

async function removeParts(
  harness: Harness,
  computer: Computer,
  parts: ContainerPart[]
): Promise<void> {
  const containers = listIds(parts, 'container');
  const networks = listIds(parts, 'network');
  const volumes = listIds(parts, 'volume');
  const steps = [
    ...(containers.length === 0 ? [] : [writeRemovalScript(harness, containers)]),
    ...(networks.length === 0 ? [] : [`docker network rm ${quoteWords(networks)} >/dev/null`]),
    ...(volumes.length === 0 ? [] : [`docker volume rm ${quoteWords(volumes)} >/dev/null`]),
  ];

  if (steps.length > 0) {
    await runOnComputer(harness, computer, { script: steps.join('\n') });
  }
}

function listIds(parts: ContainerPart[], kind: PartKind): string[] {
  return parts.filter(part => part.kind === kind).map(part => part.id);
}

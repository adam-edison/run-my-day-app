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
import { forgetComputer, markComputerStopped } from './used-computers';

const STOP_SECONDS = 5;
const REMOVAL_CHECKS = 10;
const PART_COMMANDS = {
  container: {
    list: 'docker ps --all',
    remove: 'docker rm --force --volumes',
    nameFormat: '{{.ID}} {{.Names}}',
  },
  network: {
    list: 'docker network ls',
    remove: 'docker network rm',
    nameFormat: '{{.ID}} {{.Name}}',
  },
  volume: { list: 'docker volume ls', remove: 'docker volume rm', nameFormat: '{{.Name}}' },
} satisfies Record<PartKind, { list: string; remove: string; nameFormat: string }>;

export async function removeLeftoverContainers(
  harness: Harness,
  computer: Computer
): Promise<number> {
  const places = listSavedPlaces(harness).filter(place => place.computer === computer);
  const appCopyIds = new Set(places.map(place => place.appCopyId));
  const parts = await listParts(harness, computer);
  const leftovers = findLeftoverParts(parts, { appCopyIds, isRunning });
  await removeParts(harness, computer, leftovers);

  if (places.length === 0 && leftovers.length === parts.length) {
    forgetComputer(harness, computer);
  }

  return leftovers.filter(part => part.kind === 'container').length;
}

export async function stopContainers(harness: Harness, computer: Computer): Promise<void> {
  const parts = await listParts(harness, computer);
  const containers = parts.filter(part => part.kind === 'container');
  await removeParts(harness, computer, containers);
  markComputerStopped(harness, computer);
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
    writeForcedRemoval(containerNames),
  ].join('\n');
}

export function writeForcedRemoval(containerNames: string[]): string {
  return writePartRemoval('container', containerNames);
}

async function listParts(harness: Harness, computer: Computer): Promise<ContainerPart[]> {
  const filter = quoteForShell(`label=${HARNESS_LABEL}=${harness.repositoryFolder}`);
  const kinds = Object.keys(PART_COMMANDS) as PartKind[];
  const commands = kinds.map(kind => {
    const format = quoteForShell(writeListFormat(kind));
    return `${PART_COMMANDS[kind].list} --filter ${filter} --format ${format}`;
  });
  const output = await runOnComputer(harness, computer, {
    script: commands.join('\n'),
    isQuick: true,
  });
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
    ...(networks.length === 0 ? [] : [writePartRemoval('network', networks)]),
    ...(volumes.length === 0 ? [] : [writePartRemoval('volume', volumes)]),
  ];

  if (steps.length > 0) {
    await runOnComputer(harness, computer, { script: steps.join('\n'), isQuick: true });
  }
}

function writePartRemoval(kind: PartKind, names: string[]): string {
  const { list, remove, nameFormat } = PART_COMMANDS[kind];
  const patterns = names.map(name => `-e ${quoteForShell(name)}`).join(' ');
  return [
    `${remove} ${quoteWords(names)} >/dev/null 2>&1 || true`,
    `for check in $(seq ${REMOVAL_CHECKS}); do`,
    `  listed=$(${list} --format ${quoteForShell(nameFormat)})`,
    `  if ! grep -qwF ${patterns} <<< "$listed"; then break; fi`,
    `  if [ "$check" = ${REMOVAL_CHECKS} ]; then echo 'A ${kind} was not removed' >&2; exit 1; fi`,
    '  sleep 0.5',
    'done',
  ].join('\n');
}

function listIds(parts: ContainerPart[], kind: PartKind): string[] {
  return parts.filter(part => part.kind === kind).map(part => part.id);
}

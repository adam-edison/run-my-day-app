import type { Computer } from './stream-place.domain';

const DOPPLER_CONFIG = '--project run-my-day --config dev';
const TOKEN_VOLUME = 'run-my-day-harness-doppler';

export function writeSettingsCheck(computer: Computer, image: string): string {
  const doppler = writeDopplerCommand(computer, image);
  return `${doppler} secrets --only-names ${DOPPLER_CONFIG} >/dev/null`;
}

export function writeSettingsDownload(computer: Computer, image: string): string {
  const doppler = writeDopplerCommand(computer, image);
  return `${doppler} secrets download --no-file --format docker ${DOPPLER_CONFIG}`;
}

function writeDopplerCommand(computer: Computer, image: string): string {
  return computer === 'macMini'
    ? `docker run --rm --volume ${TOKEN_VOLUME}:/root/.doppler ${image} doppler`
    : 'doppler';
}

export const CONTRACT_VERSION = '11.0.0';

export const LOWEST_SUPPORTED_CONTRACT_VERSION_HEADER = 'X-Lowest-Supported-Contract-Version';

const RELEASE_VERSION_PATTERN = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

export function toLowestSupportedContractVersion(contractVersion: string): string {
  const majorVersion = toMajorVersion(contractVersion);
  return `${majorVersion}.0.0`;
}

export function isBelowLowestSupportedVersion(
  buildContractVersion: string,
  lowestSupportedVersion: string
): boolean {
  if (!isReleaseVersion(lowestSupportedVersion)) {
    return false;
  }

  const buildMajorVersion = toMajorVersion(buildContractVersion);
  const lowestSupportedMajorVersion = toMajorVersion(lowestSupportedVersion);
  return buildMajorVersion < lowestSupportedMajorVersion;
}

function isReleaseVersion(version: string): boolean {
  return RELEASE_VERSION_PATTERN.test(version);
}

function toMajorVersion(version: string): number {
  const match = RELEASE_VERSION_PATTERN.exec(version);
  if (match === null) {
    throw new Error(`Expected a <major>.<minor>.<patch> version instead of "${version}"`);
  }

  return Number(match[1]);
}

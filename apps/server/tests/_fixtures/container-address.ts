import type { StartedTestContainer } from 'testcontainers';

export interface ContainerAddress {
  host: string;
  port: number;
}

export function findContainerAddress(
  container: StartedTestContainer,
  port: number
): ContainerAddress {
  if (process.env.TESTS_RUN_IN_DOCKER !== 'true') {
    return { host: container.getHost(), port: container.getMappedPort(port) };
  }

  const [networkName = ''] = container.getNetworkNames();
  return { host: container.getIpAddress(networkName), port };
}

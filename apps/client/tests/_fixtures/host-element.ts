import { screen } from 'expo-router/testing-library';

type HostElement = ReturnType<typeof screen.container.queryAll>[number];

export function getOnlyHostElement(matches: (element: HostElement) => boolean): HostElement {
  const [element, ...others] = screen.container.queryAll(matches);

  if (element === undefined || others.length > 0) {
    throw new Error('Expected exactly one matching host element.');
  }

  return element;
}

import type { PropsWithChildren, ReactElement } from 'react';

import type { AppClients } from '../../src/app.domain';
import { AppClientsContext } from '../../src/app.context';
import { MusicLibraryProvider } from '../../src/music-library/components/MusicLibraryProvider.component';
import { RoutineRunProvider } from '../../src/routine-run/components/RoutineRunProvider.component';
import { ThemeChoiceProvider } from '../../src/theme/components/ThemeChoiceProvider.component';

export function createAppClientsWrapper(clients: AppClients) {
  return FakeAppLayout.bind(undefined, clients);
}

function FakeAppLayout(clients: AppClients, { children }: PropsWithChildren): ReactElement {
  return (
    <AppClientsContext value={clients}>
      <ThemeChoiceProvider>
        <MusicLibraryProvider isShown>
          <RoutineRunProvider isShown>{children}</RoutineRunProvider>
        </MusicLibraryProvider>
      </ThemeChoiceProvider>
    </AppClientsContext>
  );
}

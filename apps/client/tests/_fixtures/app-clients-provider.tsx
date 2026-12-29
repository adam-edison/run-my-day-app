import type { PropsWithChildren, ReactElement } from 'react';

import type { AppClients } from '../../src/app.domain';
import { AnnouncementProvider } from '../../src/announcement/components/AnnouncementProvider.component';
import { AppClientsContext } from '../../src/app.context';
import { MusicLibraryProvider } from '../../src/music-library/components/MusicLibraryProvider.component';
import { MusicPlayerProvider } from '../../src/music-player/components/MusicPlayerProvider.component';
import { RoutineRunProvider } from '../../src/routine-run/components/RoutineRunProvider.component';
import { ThemeChoiceProvider } from '../../src/theme/components/ThemeChoiceProvider.component';

export function createAppClientsWrapper(clients: AppClients) {
  return FakeAppLayout.bind(undefined, clients);
}

export function createProtectedAppWrapper(clients: AppClients) {
  return FakeRootLayout.bind(undefined, clients);
}

function FakeAppLayout(clients: AppClients, { children }: PropsWithChildren): ReactElement {
  return FakeRootLayout(clients, {
    children: (
      <MusicLibraryProvider isShown>
        <RoutineRunProvider isShown>
          <AnnouncementProvider isShown>
            <MusicPlayerProvider isShown>{children}</MusicPlayerProvider>
          </AnnouncementProvider>
        </RoutineRunProvider>
      </MusicLibraryProvider>
    ),
  });
}

function FakeRootLayout(clients: AppClients, { children }: PropsWithChildren): ReactElement {
  return (
    <AppClientsContext value={clients}>
      <ThemeChoiceProvider>{children}</ThemeChoiceProvider>
    </AppClientsContext>
  );
}

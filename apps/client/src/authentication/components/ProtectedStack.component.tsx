import { Stack } from 'expo-router';

import { AnnouncementProvider } from '../../announcement/components/AnnouncementProvider.component';
import { useAppClients } from '../../app.context';
import { useBuildSupportStatus } from '../../app-update/hooks/use-build-support-status.hook';
import { CalendarReadContext } from '../../calendar/calendar.context';
import { useCalendarReads } from '../../calendar/hooks/use-calendar-reads.hook';
import { ConnectionContext } from '../../connection/connection.context';
import { useConnection } from '../../connection/hooks/use-connection.hook';
import { useAutomaticTimeZone } from '../../day-and-time/hooks/use-automatic-time-zone.hook';
import { useDeviceSync } from '../../device-data/hooks/use-device-sync.hook';
import { LastHistoryProvider } from '../../history/components/LastHistoryProvider.component';
import { NextPageNoticeProvider } from '../../layout/components/NextPageNoticeProvider.component';
import { MusicLibraryProvider } from '../../music-library/components/MusicLibraryProvider.component';
import { MusicPlayerProvider } from '../../music-player/components/MusicPlayerProvider.component';
import { AppNavigation } from '../../navigation/components/AppNavigation.component';
import { pageStackRouter } from '../../navigation/page-stack-router';
import { RoutineRunProvider } from '../../routine-run/components/RoutineRunProvider.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { useReturnAddress } from '../hooks/use-return-address.hook';
import { useSignedInState } from '../hooks/use-signed-in-state.hook';

export function ProtectedStack() {
  const { sessionState } = useAppClients();
  const { isSignedIn, isExpired } = useSignedInState(sessionState);
  useReturnAddress(isSignedIn, isExpired);
  const isSupportedBuild = useBuildSupportStatus() === 'supported';
  const isAppShown = isSignedIn && isSupportedBuild;
  useAutomaticTimeZone(isAppShown);
  const calendarRead = useCalendarReads(isAppShown);
  useDeviceSync(isAppShown);
  const connection = useConnection(isAppShown);
  const colors = useThemeColors();

  return (
    <ConnectionContext value={connection}>
      <CalendarReadContext value={calendarRead}>
        <MusicLibraryProvider isShown={isAppShown}>
          <RoutineRunProvider isShown={isAppShown}>
            <AnnouncementProvider isShown={isAppShown}>
              <MusicPlayerProvider isShown={isAppShown}>
                <LastHistoryProvider isShown={isAppShown}>
                  <AppNavigation isShown={isAppShown} isExpired={isExpired}>
                    <NextPageNoticeProvider>
                      <Stack
                        UNSTABLE_router={pageStackRouter}
                        screenOptions={{
                          headerShown: false,
                          contentStyle: { backgroundColor: colors.background },
                        }}
                      >
                        <Stack.Protected guard={isAppShown}>
                          <Stack.Screen name="index" />
                          <Stack.Screen name="day" />
                          <Stack.Screen name="schedule" />
                          <Stack.Screen name="routines/index" />
                          <Stack.Screen
                            name="routines/[id]/(editor)"
                            dangerouslySingular={toScreenId}
                          />
                          <Stack.Screen name="routines/[id]/run" />
                          <Stack.Screen name="blocks/index" />
                          <Stack.Screen name="blocks/archived" />
                          <Stack.Screen
                            name="blocks/[id]/(editor)"
                            dangerouslySingular={toScreenId}
                          />
                          <Stack.Screen name="blocks/[id]/run" />
                          <Stack.Screen name="tasks/index" />
                          <Stack.Screen name="tasks/[id]" />
                          <Stack.Screen name="tasks/views/[id]/plan" />
                          <Stack.Screen name="history/index" />
                          <Stack.Screen name="library/index" />
                          <Stack.Screen name="library/artist" />
                          <Stack.Screen name="library/album" />
                          <Stack.Screen name="library/genre" />
                          <Stack.Screen name="playlists/index" />
                          <Stack.Screen name="playlists/archived" />
                          <Stack.Screen name="playlists/[id]" dangerouslySingular={toScreenId} />
                          <Stack.Screen name="sounds" />
                          <Stack.Screen name="settings/index" />
                          <Stack.Screen name="settings/announcements" />
                          <Stack.Screen name="settings/calendar" />
                          <Stack.Screen name="settings/categories" />
                          <Stack.Screen name="settings/music-library" />
                          <Stack.Screen name="settings/files-not-added" />
                          <Stack.Screen name="settings/changed-tracks" />
                          <Stack.Screen name="settings/day-and-time" />
                          <Stack.Screen name="settings/display" />
                          <Stack.Screen name="settings/tags" />
                        </Stack.Protected>
                        <Stack.Protected guard={isSupportedBuild && !isSignedIn}>
                          <Stack.Screen name="sign-in" />
                          <Stack.Screen name="create-account" />
                        </Stack.Protected>
                        <Stack.Protected guard={!isSupportedBuild}>
                          <Stack.Screen name="unsupported-build" />
                        </Stack.Protected>
                      </Stack>
                    </NextPageNoticeProvider>
                  </AppNavigation>
                </LastHistoryProvider>
              </MusicPlayerProvider>
            </AnnouncementProvider>
          </RoutineRunProvider>
        </MusicLibraryProvider>
      </CalendarReadContext>
    </ConnectionContext>
  );
}

function toScreenId(_name: string, params: Record<string, unknown>): string {
  return String(params.id);
}

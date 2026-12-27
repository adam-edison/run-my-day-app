import { ScrollView, StyleSheet } from 'react-native';

import { TextButton } from '../../form/components/TextButton.component';
import { PageMessage } from '../../layout/components/PageMessage.component';
import { useScreenTitleNote } from '../../layout/hooks/use-screen-title-note.hook';
import { useMusicLibrary } from '../hooks/use-music-library.hook';
import { SUPPORT_TEXTS, toNoticeText } from '../music-library.messages';
import { BraveSettingLink } from './BraveSettingLink.component';
import { MusicFolderList } from './MusicFolderList.component';
import { PageNotice } from '../../layout/components/PageNotice.component';
import { TracksPerPageRow } from './TracksPerPageRow.component';

export function MusicFoldersScreen() {
  const { state, support, retryLoad, requestAccess, ...actions } = useMusicLibrary();
  const { phase, notice } = state;

  useScreenTitleNote({ text: 'Settings', place: 'above' });

  if (support !== 'supported') {
    return (
      <>
        <PageNotice text={SUPPORT_TEXTS[support]}>
          {support === 'needsBraveSetting' && <BraveSettingLink />}
        </PageNotice>
        <TracksPerPageRow />
      </>
    );
  }

  if (phase === 'closed' || phase === 'loading') {
    return <PageMessage kind="loading" message="Loading your music folders…" />;
  }

  if (phase === 'loadFailed') {
    return (
      <PageMessage
        kind="failed"
        message="Your music folders could not be loaded."
        onRetry={retryLoad}
      />
    );
  }

  return (
    <>
      {notice !== null && (
        <PageNotice text={toNoticeText(notice)} isAlert>
          {notice.type === 'listedNotAllowed' && (
            <TextButton title="Allow" onPress={() => requestAccess(notice.folderId)} />
          )}
        </PageNotice>
      )}
      <ScrollView style={styles.settings}>
        <MusicFolderList state={state} {...actions} />
        <TracksPerPageRow />
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  settings: { flex: 1, minHeight: 0 },
});

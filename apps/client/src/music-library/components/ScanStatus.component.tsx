import type { ScanProgress } from '@run-my-day/core/music-library-screen';
import Folder from 'lucide-react-native/icons/folder';

import { IconSettingRow } from '../../layout/components/IconSettingRow.component';
import { ProgressRow } from '../../layout/components/ProgressRow.component';
import { toFileProgressText, toFolderProgressText } from '../music-library.messages';

export function ScanStatus({ progress }: { progress: ScanProgress }) {
  if (progress.type === 'folders') {
    return (
      <IconSettingRow icon={Folder} label="Finding music" value={toFolderProgressText(progress)} />
    );
  }

  return (
    <ProgressRow
      progressLabel="Scan progress"
      value={progress.readCount}
      total={progress.fileCount}
      text={toFileProgressText(progress)}
    />
  );
}

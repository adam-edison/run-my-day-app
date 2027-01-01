import { toOverText } from '@run-my-day/core/block-screen';
import Calendar from 'lucide-react-native/icons/calendar';
import Gauge from 'lucide-react-native/icons/gauge';
import StickyNote from 'lucide-react-native/icons/sticky-note';
import Timer from 'lucide-react-native/icons/timer';
import { StyleSheet, View } from 'react-native';

import { DetailRow } from '../../layout/components/DetailRow.component';
import { detailRowLineHeight } from '../../layout/detail-row.domain';
import { DetailIcon } from '../../task/components/DetailIcon.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { fontSize } from '../../theme/theme.domain';
import type { BlockDetailsProps } from '../block.domain';
import { toNextEventText, toPlannedText } from '../block.messages';
import { BlockBufferRow } from './BlockBufferRow.component';
import { BlockRepeatRow } from './BlockRepeatRow.component';
import { OverText } from './OverText.component';

export function BlockDetails({
  name,
  outlook,
  bufferMinutes,
  isRepeating,
  announcementsText,
  canEdit,
  onOpenAnnouncements,
  onChangeBuffer,
  onChangeRepeat,
}: BlockDetailsProps) {
  const { nextText, overMinutes } = outlook;
  const plannedText = toPlannedText(outlook);
  const isOver = overMinutes > 0;
  const plannedOver = (
    <View style={styles.planned}>
      <ThemedText style={styles.text}>{plannedText}</ThemedText>
      <OverText minutes={overMinutes} />
    </View>
  );

  return (
    <View>
      <DetailRow
        label="Runs with"
        value={`Events named "${name}"`}
        icon={<DetailIcon icon={Calendar} />}
      />
      <DetailRow
        label="Next"
        value={toNextEventText(outlook)}
        icon={<DetailIcon icon={Timer} />}
        isEmpty={nextText === null}
      />
      <DetailRow
        label="Planned"
        value={plannedText}
        spokenValue={isOver ? `${plannedText}, ${toOverText(overMinutes)}` : undefined}
        badge={isOver ? plannedOver : undefined}
        icon={<DetailIcon icon={Gauge} />}
      />
      <BlockBufferRow
        bufferMinutes={bufferMinutes}
        canEdit={canEdit}
        onChangeBuffer={onChangeBuffer}
      />
      <BlockRepeatRow isRepeating={isRepeating} canEdit={canEdit} onChangeRepeat={onChangeRepeat} />
      <DetailRow
        label="Announces"
        value={announcementsText}
        icon={<DetailIcon icon={StickyNote} />}
        arrow="page"
        canPress
        onPress={onOpenAnnouncements}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  planned: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 5 },
  text: { fontSize: fontSize.button, lineHeight: detailRowLineHeight },
});

import { Platform } from 'react-native';

import { WordButton } from '../../form/components/WordButton.component';
import { PageNotice } from '../../layout/components/PageNotice.component';
import type { CalendarNoticesProps } from '../calendar.domain';
import { calendarMessages, toProblemText } from '../calendar.messages';

export function CalendarNotices({
  status,
  message,
  isBusy,
  onConnect,
  onRetry,
}: CalendarNoticesProps) {
  const problemText = toProblemText(status, message);
  const isAlert = status.state === 'connected' || status.state === 'calendarsUnavailable';

  return (
    <>
      {problemText !== null && (
        <PageNotice text={problemText} isAlert={isAlert}>
          {status.state === 'reconnectNeeded' && Platform.OS === 'web' && (
            <WordButton text="Connect" isStrong isBusy={isBusy} onPress={onConnect} />
          )}
          {status.state === 'calendarsUnavailable' && (
            <WordButton text="Try again" isStrong isBusy={isBusy} onPress={onRetry} />
          )}
        </PageNotice>
      )}
      {message !== null && <PageNotice text={calendarMessages[message]} isAlert />}
    </>
  );
}

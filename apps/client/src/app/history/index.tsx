import { HistoryScreen } from '../../history/components/HistoryScreen.screen';
import { ScreenLayout } from '../../navigation/components/ScreenLayout.component';

export default function History() {
  return (
    <ScreenLayout title="History" isWide hasList>
      <HistoryScreen />
    </ScreenLayout>
  );
}

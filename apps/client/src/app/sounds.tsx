import { ScreenLayout } from '../navigation/components/ScreenLayout.component';
import { SoundsScreen } from '../own-sound/components/SoundsScreen.screen';

export default function Sounds() {
  return (
    <ScreenLayout title="Sounds" isWide>
      <SoundsScreen />
    </ScreenLayout>
  );
}

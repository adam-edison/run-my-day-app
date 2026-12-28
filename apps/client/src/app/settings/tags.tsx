import { LabelsScreen } from '../../label/components/LabelsScreen.screen';
import { ScreenLayout } from '../../navigation/components/ScreenLayout.component';

export default function TagsPage() {
  return (
    <ScreenLayout title="Tags">
      <LabelsScreen kind="tag" />
    </ScreenLayout>
  );
}

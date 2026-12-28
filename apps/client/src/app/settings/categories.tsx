import { LabelsScreen } from '../../label/components/LabelsScreen.screen';
import { ScreenLayout } from '../../navigation/components/ScreenLayout.component';

export default function CategoriesPage() {
  return (
    <ScreenLayout title="Categories">
      <LabelsScreen kind="category" />
    </ScreenLayout>
  );
}

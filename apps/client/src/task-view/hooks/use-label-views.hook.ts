import { useLabelManage } from '../../label/hooks/use-label-manage.hook';
import type { LabelDialogsProps, LoadedLabels } from '../../label/label.domain';
import { toLabelProblemText } from '../../label/label.messages';
import { useNotice } from '../../layout/hooks/use-notice.hook';
import type { LabelViewsProps } from '../task-view.domain';

export function useLabelViews(list: LoadedLabels): {
  labelViews: LabelViewsProps;
  dialogsProps: LabelDialogsProps;
} {
  const notice = useNotice();
  const manage = useLabelManage({
    labelledTasks: list.labelledTasks,
    onMoveRefused: problem => {
      const text = toLabelProblemText(problem, 'tag');
      notice.show(text);
      list.refresh();
    },
  });
  const labelViews = { list, manage, problem: notice.message, onRefused: notice.show };

  return { labelViews, dialogsProps: manage.dialogsProps };
}

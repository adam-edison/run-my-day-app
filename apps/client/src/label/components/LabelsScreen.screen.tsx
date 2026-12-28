import { toFoundLabels } from '@run-my-day/core/label';
import { useState } from 'react';

import { PageMessage } from '../../layout/components/PageMessage.component';
import { useNotice } from '../../layout/hooks/use-notice.hook';
import { useNoticeToast } from '../../layout/hooks/use-notice-toast.hook';
import { useLabelFolds } from '../hooks/use-label-folds.hook';
import { useLabelManage } from '../hooks/use-label-manage.hook';
import { useLabels } from '../hooks/use-labels.hook';
import type { LabelsScreenProps } from '../label.domain';
import { LABEL_KIND_TEXTS, LABELS_LOAD_FAILED, toLabelProblemText } from '../label.messages';
import { LabelDialogs } from './LabelDialogs.component';
import { LabelList } from './LabelList.component';
import { LabelsHeader } from './LabelsHeader.component';

export function LabelsScreen({ kind }: LabelsScreenProps) {
  const list = useLabels();
  const { phase, labels, labelledTasks, refresh } = list;
  const [search, setSearch] = useState<string | null>(null);
  const folds = useLabelFolds(labels);
  const notice = useNotice();
  useNoticeToast(notice);
  const manage = useLabelManage({
    labelledTasks,
    onMoveRefused: problem => {
      const text = toLabelProblemText(problem, kind);
      notice.show(text);
      refresh();
    },
  });
  const { one, many } = LABEL_KIND_TEXTS[kind];
  const header = (
    <LabelsHeader
      kind={kind}
      search={search}
      folds={folds}
      onSearch={setSearch}
      onAdd={() => manage.openNew(kind)}
    />
  );

  if (phase === 'loading' || phase === 'loadFailed') {
    return (
      <>
        {header}
        {phase === 'loading' ? (
          <PageMessage kind="loading" message={`Loading your ${many}…`} />
        ) : (
          <PageMessage kind="failed" message={LABELS_LOAD_FAILED} onRetry={refresh} />
        )}
      </>
    );
  }

  const text = search ?? '';
  const isEmpty = !labels.some(label => label.kind === kind);
  const isFound = toFoundLabels({ labels, kind, search: text }).length > 0;

  return (
    <>
      {header}
      {isEmpty && (
        <PageMessage
          kind="empty"
          message={`No ${many} yet.`}
          addAction={{ title: `Add a ${one}`, onPress: () => manage.openNew(kind) }}
        />
      )}
      {!isEmpty && !isFound && <PageMessage kind="empty" message={`No ${one} matches.`} />}
      {isFound && (
        <LabelList
          kind={kind}
          look="page"
          search={text}
          list={list}
          folds={folds}
          manage={manage}
          onRefused={notice.show}
        />
      )}
      <LabelDialogs {...manage.dialogsProps} />
    </>
  );
}

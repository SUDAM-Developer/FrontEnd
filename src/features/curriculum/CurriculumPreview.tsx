import { useCallback, useState } from 'react';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { ActionButton } from '@/components/ActionButton';
import { CAN_PREVIEW } from '@/config/review';
import { semantic } from '@/styles/colors';
import { gap, padding, radius } from '@/styles/measurement';
import { typography } from '@/styles/typography';
import { DraftScreen } from './DraftScreen';
import { useTutoringDraft } from '@/features/tutoring/TutoringDraftProvider';
import { StudentInfoScreen } from './StudentInfoScreen';
import { curriculumDraftPreview } from './previewData';
import type { StudentInfo, VoucherStatus } from './input';

/** 시안에 그려진 선택 상태입니다. 화면 비교에만 사용합니다. */
const filledInfo: StudentInfo = {
  studentName: '박도윤',
  grade: '중2',
  subject: '국어',
  level: '중위권',
  goal: '내신 대비',
  name: '한서윤',
  exam: '',
  period: '3개월',
  weekly: '주 2회',
  memo: '',
};

const isVoucherStatus = (value: unknown): value is VoucherStatus =>
  value === 'used' || value === 'pending' || value === 'required';

function useBack(fallback: string) {
  const router = useRouter();
  return () => {
    if (router.canGoBack()) router.back();
    else router.replace(fallback as never);
  };
}

/** ?state=filled 로 시안의 선택 상태, ?voucher=used|pending|required 로 안내 문구를 바꿔 볼 수 있습니다. */
export function StudentInfoPreview() {
  const { state, voucher } = useLocalSearchParams<{ state?: string; voucher?: string }>();
  const back = useBack('/home');
  const [submitted, setSubmitted] = useState(false);
  const { formDrafts } = useTutoringDraft();
  const draftKey = `preview-consult:${state ?? 'empty'}`;
  const [initialInfo] = useState(
    () =>
      (formDrafts.get(draftKey) as StudentInfo | undefined) ??
      (state === 'filled' ? filledInfo : undefined),
  );
  const keep = useCallback(
    (info: StudentInfo) => formDrafts.set(draftKey, info),
    [formDrafts, draftKey],
  );
  if (!CAN_PREVIEW) return <Redirect href="/home" />;
  return (
    <>
      <StudentInfoScreen
        key={`${state}-${voucher}`}
        initialInfo={initialInfo}
        onChange={keep}
        voucherStatus={isVoucherStatus(voucher) ? voucher : 'required'}
        onBack={back}
        onSubmit={() => setSubmitted(true)}
      />
      <PreviewDialog
        visible={submitted}
        message="미리보기예요. 초안 만들기는 아직 연결되지 않았고, 입력한 내용은 저장하지 않아요."
        onClose={() => setSubmitted(false)}
      />
    </>
  );
}

/** 시안의 하단 버튼은 비활성입니다. ?state=ready 로 활성 상태를 볼 수 있습니다. */
export function DraftPreview() {
  const { state } = useLocalSearchParams<{ state?: string }>();
  const back = useBack('/dev/curriculum-input');
  const [created, setCreated] = useState(false);
  if (!CAN_PREVIEW) return <Redirect href="/home" />;
  return (
    <>
      <DraftScreen
        key={state}
        draft={curriculumDraftPreview}
        canCreate={state === 'ready'}
        onBack={back}
        onCreate={() => setCreated(true)}
      />
      <PreviewDialog
        visible={created}
        message="미리보기예요. 과외 만들기는 아직 연결되지 않았어요."
        onClose={() => setCreated(false)}
      />
    </>
  );
}

function PreviewDialog({
  visible,
  message,
  onClose,
}: {
  visible: boolean;
  message: string;
  onClose: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={s.overlay}>
        <View style={s.dialog}>
          <Text style={s.body}>{message}</Text>
          <ActionButton label="확인" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: padding[24],
    backgroundColor: '#0006',
  },
  dialog: {
    width: '100%',
    maxWidth: 342,
    gap: gap[24],
    padding: padding[24],
    borderRadius: radius.medium,
    backgroundColor: semantic.surface.input,
  },
  body: { ...typography.body[4].regular, color: semantic.text.default.neutral },
});

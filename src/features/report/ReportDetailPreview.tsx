import { router } from 'expo-router';
import { ReportDetailScreen } from './ReportDetailScreen';
import type { ReportDetail } from './types';

/** 로그인·API 없이 리포트 상세를 확인하는 개발용 화면입니다. 발송·저장은 서버로 보내지 않습니다. */
const COMMENT =
  "9월에는 장문 독해에서 큰 변화가 있었습니다. 수능특강을 진행하며 한 지문을 읽는 시간이 처음보다 눈에 띄게 줄었고, 주제를 먼저 찾고 세부 내용을 확인하는 순서가 자리를 잡았습니다.\n문법은 관계사 단원에서 실수가 잦았지만, 마지막 두 회차에는 이해도 '상'으로 올라왔습니다. 숙제 수행률은 88%로, 첫 2주보다 마지막 2주에 더 꾸준해졌습니다. 10월에는 관계사 복습과 함께 빈칸 추론 유형을 집중적으로 다룰 예정입니다.";

/** preview-2는 코멘트를 고친 뒤(다시 수정·확인 완료)의 상태를, 나머지는 처음 상태를 보여 줍니다. */
const sample = (id: string): ReportDetail => ({
  id,
  studentName: '박지후',
  teacherName: '한서윤',
  status: 'created',
  sessionCount: 8,
  periodStart: '2026-09-15',
  periodEnd: '2026-10-13',
  stats: {
    completedSessions: 8,
    totalSessions: 8,
    cancelledSessions: 0,
    homeworkRate: 88,
    understanding: '상',
  },
  progress: [
    { textbook: 'Reading Expert 1', startLesson: '2강', currentLesson: '5강' },
    { textbook: 'Grammar Zone 입문', startLesson: '3강', currentLesson: '9강' },
  ],
  comment: {
    draft: COMMENT,
    source: id === 'preview-2' ? 'AI_EDITED' : 'AI_DRAFT',
    softened: [
      {
        original: '관계사 실수 많음. 숙제를 대충 해 옴.',
        softened:
          "문법은 관계사 단원에서 실수가 잦았지만, 마지막 두 회차에는 이해도 '상'으로 올라왔습니다. 숙제도 처음보다 꾸준해졌습니다.",
      },
    ],
    reviewed: id === 'preview-2',
    drafting: false,
  },
  fee: {
    total: 375000,
    setting: '8회차 · 선불 · 9월 14일 사이클',
    editReason: '교재비 15,000원 추가',
    countedSessions: 8,
    unitPrice: 45000,
    cancellation: '없음 · 차감 없음',
    account: '국민 110537431628 한서윤',
  },
});

const back = () => {
  if (router.canGoBack()) router.back();
  else router.replace('/dev/report');
};

export function ReportDetailPreview({ id }: { id: string }) {
  return (
    <ReportDetailScreen
      key={id}
      report={sample(id)}
      onBack={back}
      parents={[{ participantId: 1, label: 'MOTHER' }]}
      onLoadComment={async () => sample(id).comment}
      onSaveComment={async (comment) => ({
        comment,
        commentSource: 'TEACHER',
        reviewed: true,
        aiStatus: 'DONE',
        softenedSentences: [],
      })}
      onSaveFee={async () => undefined}
      // 미리보기에서는 카카오 공유와 서버 발송을 하지 않습니다.
      onSend={async () => undefined}
    />
  );
}

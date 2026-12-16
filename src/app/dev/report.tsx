import { Redirect } from 'expo-router';
import { CAN_PREVIEW } from '@/config/review';
import { ReportScreen } from '@/features/report/ReportScreen';
import type { ReportState } from '@/features/report/types';

/** 로그인·API 없이 리포트 목록을 확인하는 개발용 화면입니다. 항목을 눌러도 상세는 API가 필요합니다. */
const SAMPLE: ReportState = {
  status: 'ready',
  data: {
    reports: [
      {
        id: 'preview-1',
        studentName: '윤서아',
        settlementMonth: '10월 정산',
        periodStart: '2026-09-15',
        periodEnd: '2026-10-13',
        status: 'created',
      },
      {
        id: 'preview-2',
        studentName: '김하준',
        settlementMonth: '10월 정산',
        periodStart: '2026-09-20',
        periodEnd: '2026-10-18',
        status: 'scheduled',
      },
      {
        id: 'preview-3',
        studentName: '박지우',
        settlementMonth: '10월 정산',
        periodStart: '2026-09-10',
        periodEnd: '2026-10-08',
        status: 'failed',
      },
      {
        id: 'preview-4',
        studentName: '이도윤',
        settlementMonth: '9월 정산',
        periodStart: '2026-08-15',
        periodEnd: '2026-09-12',
        status: 'sent',
        parentReadAt: '2026-09-13T21:04',
      },
      {
        id: 'preview-5',
        studentName: '최서연',
        settlementMonth: '9월 정산',
        periodStart: '2026-08-18',
        periodEnd: '2026-09-15',
        status: 'sent',
      },
    ],
  },
};

export default function ReportPreview() {
  if (!CAN_PREVIEW) return <Redirect href="/" />;
  return <ReportScreen state={SAMPLE} onRetry={() => undefined} />;
}

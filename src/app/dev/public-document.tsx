import { Redirect, useLocalSearchParams } from 'expo-router';
import { CAN_PREVIEW } from '@/config/review';
import { SessionDocumentScreen } from '@/features/parent-links/SessionDocumentLink';
import { ParentInvoiceDocumentScreen } from '@/features/parent-links/ParentInvoiceLink';
export default function Screen() {
  const { kind } = useLocalSearchParams<{ kind?: string }>();
  if (!CAN_PREVIEW) return <Redirect href="/home" />;
  if (kind === 'invoice')
    return (
      <ParentInvoiceDocumentScreen
        data={{
          invoiceId: 1,
          invoiceName: '첫 8회차',
          studentName: '테스트',
          teacherName: '테스트',
          amount: 360000,
          paymentTiming: 'PREPAID',
          settlementSessionCount: 8,
          adjustmentReason: null,
          status: 'PARTIAL',
          paidAmount: 120000,
          balance: 240000,
          confirmRequestedAt: null,
          account: { bankName: '국민', accountNumber: '00000000000001', accountHolder: '테스트' },
        }}
        message=""
        pending={false}
        onCopy={() => {}}
        onConfirm={() => {}}
      />
    );
  if (kind === 'lesson-update')
    return (
      <SessionDocumentScreen
        document={{
          kind: 'lesson-update',
          data: {
            studentName: '윤테스트',
            teacherName: '테스트',
            date: '2026-09-30',
            cycle: { noInCycle: 7, settlementSessionCount: 8 },
            understanding: 'HIGH',
            previousHomeworkResult: 'DONE',
            progress: [{ textbookName: '수능특강', startLabel: '4강', endLabel: '5강' }],
            nextHomework: '수능특강 영어 7강 예습',
            recentUpdates: [
              {
                date: '2026-09-28',
                progress: [{ textbookName: '수능특강', startLabel: '3강', endLabel: '4강' }],
              },
              {
                date: '2026-09-26',
                progress: [{ textbookName: '수능특강', startLabel: '2강', endLabel: '3강' }],
              },
            ],
          },
        }}
      />
    );
  return (
    <SessionDocumentScreen
      document={{
        kind: 'homework',
        data: {
          teacherName: '테스트',
          date: '2026-09-30',
          textbooks: ['수능특강 영어'],
          nextHomework: '7강 예습',
        },
      }}
    />
  );
}

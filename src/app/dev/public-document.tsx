import { Redirect, useLocalSearchParams } from 'expo-router';
import { CAN_PREVIEW } from '@/config/review';
import { SessionDocumentScreen } from '@/features/parent-links/SessionDocumentLink';
import { ParentInvoiceDocumentScreen } from '@/features/parent-links/ParentInvoiceLink';
import { ParentTutoringGuide } from '@/features/parent-links/ParentTutoringLink';
import {
  ParentReportScreen,
  ParentReportInvoiceSummary,
  ParentReportNextLessonSummary,
} from '@/features/parent-links/ParentReportLink';
import type { ParentReport } from '@/apis/parentReport';
import type { ParentInvoice } from '@/features/parent-links/publicModel';
import { View } from 'react-native';
const invoice: ParentInvoice = {
  invoiceId: 1,
  invoiceName: '첫 8회차',
  studentName: '테스트',
  teacherName: '테스트',
  amount: 315000,
  settlementSessionCount: 8,
  paymentTiming: 'PREPAID',
  adjustmentReason: null,
  paidAmount: 0,
  balance: 315000,
  status: 'PENDING',
  confirmRequestedAt: null,
  account: { bankName: '국민', accountNumber: '00000000000001', accountHolder: '테스트' },
};
const report: ParentReport = {
  report: {
    reportId: 1,
    status: 'SENT',
    studentName: '김테스트',
    period: { startDate: '2026-09-14', endDate: '2026-09-30' },
    stats: {
      completedCount: 7,
      targetCount: 8,
      canceledCount: 1,
      homeworkRate: 88,
      prevHomeworkRate: 80,
      understanding: { high: 4, medium: 2, low: 1 },
    },
    progress: [
      {
        textbookName: 'Reading Expert 1',
        startLabel: '2강',
        endLabel: '5강',
        textbookStatus: 'ACTIVE',
      },
      {
        textbookName: 'Grammar Zone 입문',
        startLabel: '3강',
        endLabel: '9강',
        textbookStatus: 'ACTIVE',
      },
    ],
    understandingLevel: 'HIGH',
    parents: [],
  },
  comment: '테스트 공개 코멘트입니다. 수업에서 진행한 진도와 앞으로의 학습 목표를 안내드려요.',
  teacherName: '테스트',
  sentAt: '2026-09-30',
  invoice: {
    invoiceId: 1,
    paymentTiming: 'PREPAID',
    settlementSessionCnt: 8,
    billedCycleStartDate: null,
    unitPrice: 45000,
    canceledCount: 1,
    deductionAmount: 45000,
    calculatedAmount: 315000,
    amount: 315000,
    recognizedCount: 7,
    bankCode: null,
    bankName: '국민',
    accountLast4: '0001',
    accountHolder: '테스트',
  },
};

export default function Screen() {
  const { kind } = useLocalSearchParams<{ kind?: string }>();
  if (!CAN_PREVIEW) return <Redirect href="/home" />;
  if (kind === 'tutoring')
    return (
      <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
        <ParentTutoringGuide
          data={{
            tutoringStatus: 'ACTIVE',
            header: { studentName: '테스트', teacherName: '테스트', subjects: '영어' },
            plan: null,
            info: {
              schedules: [{ dayOfWeek: 4, startTime: '19:00', endTime: '20:00' }],
              textbooks: [{ name: '테스트 교재' }],
              settlementSessionCount: 8,
              paymentTiming: 'POSTPAID',
            },
            upcoming: [{ type: 'REGULAR', date: '2026-12-23', startTime: '18:00', category: null }],
            homeworkConsent: { visible: false, agreed: false },
          }}
          token=""
          onCalendar={() => {}}
        />
      </View>
    );
  if (kind === 'report')
    return (
      <ParentReportScreen
        data={report}
        invoiceSection={
          <ParentReportInvoiceSummary
            invoice={report.invoice}
            current={invoice}
            state={{ status: 'ready', data: invoice }}
            notice=""
            pending={false}
            onCopy={() => {}}
            onConfirm={() => {}}
            onRetry={() => {}}
          />
        }
        nextLessonSection={
          <ParentReportNextLessonSummary
            nextLabel="10월 2일 (금) 18:00"
            status="ready"
            onCalendar={() => {}}
            onRetry={() => {}}
          />
        }
      />
    );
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

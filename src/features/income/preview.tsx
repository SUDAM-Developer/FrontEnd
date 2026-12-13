import { useRef, useState } from 'react';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';
import { CAN_PREVIEW } from '@/config/review';
import { IncomeScreen } from './IncomeScreen';
import { incomeFilters, invoiceGroup } from './types';
import type { IncomeData, IncomeInvoice } from './types';
const sample: IncomeData = {
  summary: { expectedAmount: 1200000, receivedAmount: 400000, outstandingAmount: 800000 },
  invoices: [
    {
      id: 'preview-1',
      studentName: '박지후',
      invoiceName: '이번 8회차',
      billedAmount: 360000,
      receivedAmount: 0,
      balance: 360000,
      status: 'CONFIRM_REQUESTED',
      statusLineType: 'PARENT_CONFIRMED',
      statusAt: '2026-10-01T19:54:00',
      parents: [{ participantId: 1, label: 'MOTHER' }],
    },
    {
      id: 'preview-2',
      studentName: '윤서아',
      invoiceName: '이번 4회차',
      billedAmount: 200000,
      receivedAmount: 120000,
      balance: 80000,
      status: 'PARTIAL',
      statusLineType: 'PARTIAL_PAID',
      statusAt: '2026-10-01T09:01:00',
      parents: [{ participantId: 2, label: 'MOTHER' }],
    },
  ],
};
export function IncomePreview() {
  const { state, scenario, filter } = useLocalSearchParams<{
    state?: string;
    scenario?: string;
    filter?: string;
  }>();
  const [data, setData] = useState<IncomeData>(() => {
    if (state === 'empty')
      return {
        summary: { expectedAmount: 0, receivedAmount: 0, outstandingAmount: 0 },
        invoices: [],
      };
    if (state === 'paid')
      return {
        ...sample,
        invoices: [
          {
            ...sample.invoices[0],
            id: 'preview-3',
            studentName: '이도윤',
            billedAmount: 400000,
            receivedAmount: 400000,
            balance: 0,
            status: 'PAID',
            statusAt: '2026-10-01T09:01:00',
          },
        ],
      };
    if (state === 'unpaid')
      return {
        ...sample,
        invoices: [
          { ...sample.invoices[0], status: 'PENDING', statusLineType: 'REMINDER_SCHEDULED' },
        ],
      };
    return structuredClone(sample);
  });
  const attempts = useRef(0);
  if (!CAN_PREVIEW) return <Redirect href="/income" />;
  const initialFilter = incomeFilters.find((item) => item.id === filter)?.id ?? 'all';
  return (
    <View style={{ flex: 1 }}>
      <Text style={{ fontSize: 11, padding: 6, textAlign: 'center', backgroundColor: '#FFF4DE' }}>
        수입 화면 미리보기 · 실제 조회·저장·발송이 아닙니다
      </Text>
      <IncomeScreen
        initialFilter={initialFilter}
        state={state === 'loading' ? { status: 'loading' } : { status: 'ready', data }}
        onConfirmPayment={async (id, amount) => {
          const attempt = ++attempts.current;
          await new Promise((resolve) => setTimeout(resolve, scenario === 'loading' ? 1500 : 150));
          if (scenario === 'error' && attempt === 1)
            throw new Error('저장하지 못했어요. 다시 시도해 주세요.');
          const invoice = data.invoices.find((item) => item.id === id)!;
          const delta = amount ?? invoice.billedAmount - invoice.receivedAmount;
          const paid = Math.min(invoice.billedAmount, invoice.receivedAmount + delta);
          const result: IncomeInvoice = {
            ...invoice,
            receivedAmount: paid,
            balance: invoice.billedAmount - paid,
            status: paid >= invoice.billedAmount ? 'PAID' : 'PARTIAL',
            statusLineType: paid >= invoice.billedAmount ? 'NONE' : 'PARTIAL_PAID',
            statusAt: '2026-10-01T09:01:00',
          };
          setData((current) => ({
            ...current,
            summary: {
              ...current.summary,
              receivedAmount: current.summary.receivedAmount + delta,
              outstandingAmount: Math.max(0, current.summary.outstandingAmount - delta),
            },
            invoices: current.invoices.map((item) => (item.id === id ? result : item)),
          }));
          return result;
        }}
        onResend={async (id) => {
          await new Promise((resolve) => setTimeout(resolve, 150));
          const invoice = data.invoices.find((item) => item.id === id);
          if (!invoice || invoiceGroup(invoice) === 'paid')
            throw new Error('공유할 미입금액이 없어요.');
        }}
      />
    </View>
  );
}

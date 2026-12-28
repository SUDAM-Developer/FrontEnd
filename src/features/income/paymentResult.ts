import type { IncomeData, IncomeInvoice } from './types';

/** 서버가 확정한 청구 결과의 차이만 반영합니다. 입력액이나 목록의 부분 합계로 추정하지 않습니다. */
export function applyConfirmedPayment(data: IncomeData, result: IncomeInvoice): IncomeData {
  const before = data.invoices.find((invoice) => invoice.id === result.id);
  if (!before) return data;
  const balance = (invoice: IncomeInvoice) =>
    invoice.balance ?? invoice.billedAmount - invoice.receivedAmount;
  return {
    ...data,
    summary: {
      expectedAmount: data.summary.expectedAmount + result.billedAmount - before.billedAmount,
      receivedAmount: data.summary.receivedAmount + result.receivedAmount - before.receivedAmount,
      outstandingAmount: data.summary.outstandingAmount + balance(result) - balance(before),
    },
    invoices: data.invoices.map((invoice) => (invoice.id === result.id ? result : invoice)),
  };
}

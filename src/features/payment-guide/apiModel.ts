import type { PaymentGuideData } from './types';
import type { DepositStatusData } from '@/features/deposit-status/types';
export const products = ['BUNDLE', 'CURRICULUM_PASS', 'SUBSCRIPTION'] as const;
export type Product = (typeof products)[number];
export type Checkout = {
  product: Product;
  productName: string;
  amount: number;
  depositorName: string;
  account: { bankName: string; accountNumber: string; accountHolder: string };
  introUnlocked: boolean;
  bundleUpgradeAmount: number | null;
  pendingRequestId: number | null;
};
export type PaymentRequest = {
  paymentRequestId: number;
  product: Product;
  productName: string;
  amount: number;
  depositorName: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  requestedAt: string;
  processedAt: string | null;
};
export function productParam(value: unknown): Product {
  if (value === undefined) return 'BUNDLE';
  if (!products.includes(value as Product)) throw new Error('결제할 상품을 확인해 주세요.');
  return value as Product;
}
const positive = (v: unknown) => Number.isSafeInteger(v) && (v as number) > 0;
export function parseCheckout(v: Checkout, product: Product) {
  if (
    !v ||
    v.product !== product ||
    !v.productName?.trim() ||
    !Number.isSafeInteger(v.amount) ||
    v.amount < 0 ||
    !v.depositorName?.trim() ||
    typeof v.introUnlocked !== 'boolean' ||
    !v.account?.bankName?.trim() ||
    !v.account.accountHolder?.trim() ||
    !/^\d[\d-]{8,28}\d$/.test(v.account.accountNumber) ||
    (v.pendingRequestId !== null && !positive(v.pendingRequestId)) ||
    (v.bundleUpgradeAmount !== null &&
      (!Number.isSafeInteger(v.bundleUpgradeAmount) || v.bundleUpgradeAmount < 0))
  )
    throw new Error('결제 안내 정보를 확인할 수 없어요. 다시 불러와 주세요.');
  return v;
}
export function parsePayment(v: PaymentRequest, id?: string) {
  if (
    !v ||
    !positive(v.paymentRequestId) ||
    (id !== undefined && String(v.paymentRequestId) !== id) ||
    !products.includes(v.product) ||
    !v.productName?.trim() ||
    !Number.isSafeInteger(v.amount) ||
    v.amount < 0 ||
    !v.depositorName?.trim() ||
    !['PENDING', 'APPROVED', 'REJECTED'].includes(v.status) ||
    !v.requestedAt ||
    !Number.isFinite(new Date(v.requestedAt).getTime()) ||
    (v.processedAt !== null && !Number.isFinite(new Date(v.processedAt).getTime()))
  )
    throw new Error('입금 요청 정보를 확인할 수 없어요. 다시 불러와 주세요.');
  return v;
}
export function checkoutView(v: Checkout): PaymentGuideData {
  return {
    title: v.productName,
    products: [
      { id: v.product, title: v.productName, description: '입금 확인과 승인 후 이용할 수 있어요.' },
    ],
    productPrice: v.amount,
    transferAmount: v.amount,
    payerName: v.depositorName,
    account: {
      bankName: v.account.bankName,
      displayNumber: v.account.accountNumber,
      holderName: v.account.accountHolder,
      clipboardText: v.account.accountNumber,
    },
    instructions:
      '실제 이체 후 [입금했어요]를 눌러 주세요. 요청만으로 결제가 승인되거나 유료 내용이 열리지는 않습니다.',
  };
}
function timeLabel(v: string | null) {
  return v ? v.replace('T', ' ').slice(0, 16) : undefined;
}
export function paymentView(v: PaymentRequest): DepositStatusData {
  return {
    state: ({ PENDING: 'pending', APPROVED: 'approved', REJECTED: 'rejected' } as const)[v.status],
    amount: v.amount,
    productName: v.productName,
    payerName: v.depositorName,
    requestedAtLabel: timeLabel(v.requestedAt)!,
    approvedAtLabel: v.status === 'APPROVED' ? timeLabel(v.processedAt) : undefined,
  };
}

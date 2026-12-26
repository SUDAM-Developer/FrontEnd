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
const introductionProduct = {
  id: 'introduction',
  title: '소개서 전문',
  description: '바로 열려요 · 길이 2가지, 칸별 고치기, 복사',
};
const curriculumProduct = {
  id: 'curriculum',
  title: '커리큘럼 이용권 1회',
  description: '학생 문의가 오면 커리큘럼 · 수업 계획서 · 승인일부터 1개월 (연장 1회)',
};
const passInstructions =
  '입금 후 [입금했어요]를 눌러 주세요. 수담이 통장을 확인하고 승인하면 알림과 함께 바로 열려요. 확인이 안 되면 카톡으로 연락드려요. 한 달 안에 학생 문의가 없으면 이용권을 한 번 연장할 수 있어요(환불은 없어요).';

export function checkoutView(v: Checkout): PaymentGuideData {
  return {
    title: v.productName,
    products:
      v.product === 'BUNDLE'
        ? [introductionProduct, curriculumProduct]
        : v.product === 'CURRICULUM_PASS'
          ? [curriculumProduct]
          : [
              {
                id: v.product,
                title: v.productName,
                description: '입금 확인과 승인 후 이용할 수 있어요.',
              },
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
      v.product === 'SUBSCRIPTION'
        ? '실제 이체 후 [입금했어요]를 눌러 주세요. 요청만으로 결제가 승인되거나 유료 내용이 열리지는 않습니다.'
        : passInstructions,
  };
}
/** 서버 시각(2026-10-03T14:10:00)을 '10월 3일 오후 2:10'으로 바꿉니다. */
function timeLabel(v: string | null) {
  const parts = v?.match(/^\d{4}-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
  if (!parts) return v ?? undefined;
  const [, month, day, hour, minute] = parts;
  const h = Number(hour);
  return `${Number(month)}월 ${Number(day)}일 ${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${minute}`;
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

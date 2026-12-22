import type { WithdrawalCheck } from './types';

type Response = {
  pendingConfirmCount: number;
  pendingConfirms: { studentName: string; balance: number }[];
  hasPendingPayment: boolean;
  hasActiveSubscription: boolean;
  hasAvailablePass: boolean;
};

/** 확인할 수 없는 응답을 '해당 없음'으로 보지 않고 실패로 처리합니다. */
export function parseWithdrawalCheck(value: unknown): WithdrawalCheck {
  const v = value as Response | null;
  if (
    !v ||
    !Array.isArray(v.pendingConfirms) ||
    !Number.isSafeInteger(v.pendingConfirmCount) ||
    v.pendingConfirmCount < v.pendingConfirms.length ||
    (v.pendingConfirmCount > 0 && v.pendingConfirms.length === 0) ||
    v.pendingConfirms.some(
      (item) => !item || typeof item.studentName !== 'string' || !Number.isFinite(item.balance),
    ) ||
    [v.hasPendingPayment, v.hasActiveSubscription, v.hasAvailablePass].some(
      (flag) => typeof flag !== 'boolean',
    )
  )
    throw new Error('탈퇴 전 확인 정보를 읽을 수 없어요.');
  return {
    pendingCount: v.pendingConfirmCount,
    payments: v.pendingConfirms.map(({ studentName, balance }) => ({
      studentName,
      amount: balance,
    })),
    hasPendingPayment: v.hasPendingPayment,
    hasActiveSubscription: v.hasActiveSubscription,
    hasAvailablePass: v.hasAvailablePass,
  };
}

import { nextWonDigits, onlyDigits } from '@/utils/won';

/** 0원도 유효한 교육비이며, 원 접미사를 지우면 마지막 숫자를 지우는 동작을 유지합니다. */
export function nextFeeDigits(previous: string, text: string) {
  const digits = onlyDigits(text);
  if (previous && !text.endsWith('원') && digits === previous) return previous.slice(0, -1);
  return nextWonDigits(previous, text) || (digits ? '0' : '');
}

export function validFeeEdit(amount: string, reason: string) {
  return (
    /^\d+$/.test(amount) &&
    Number.isSafeInteger(Number(amount)) &&
    Number(amount) <= 10000000 &&
    reason.trim().length > 0 &&
    reason.length <= 200
  );
}

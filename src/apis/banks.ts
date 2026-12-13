import { request } from './client';
export type Bank = { code: string | null; name: string };
export type LastAccount = {
  bankCode: string | null;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
};
export async function getBanks(signal?: AbortSignal): Promise<Bank[]> {
  const result = await request<{ banks: Bank[] }>('/api/v1/banks', { signal });
  if (
    !Array.isArray(result.banks) ||
    result.banks.some((bank) => !/^\d{3}$/.test(bank.code ?? '') || !bank.name?.trim())
  )
    throw new Error('은행 목록을 확인할 수 없어요. 다시 시도해 주세요.');
  return result.banks;
}
export async function getLastAccount(signal?: AbortSignal): Promise<LastAccount | null> {
  const result = await request<{ account: LastAccount | null }>('/api/v1/tutorings/last-account', {
    signal,
  });
  const a = result.account;
  if (a === null) return null;
  if (
    !a ||
    !a.bankName?.trim() ||
    !a.accountHolder?.trim() ||
    !/^[0-9-]+$/.test(a.accountNumber) ||
    !/^\d{10,14}$/.test(a.accountNumber.replaceAll('-', '')) ||
    (a.bankCode != null && !/^\d{3}$/.test(a.bankCode))
  )
    throw new Error('지난 과외 계좌를 확인할 수 없어요. 직접 입력하거나 다시 시도해 주세요.');
  return a;
}

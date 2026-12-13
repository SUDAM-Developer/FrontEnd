export async function copyText(value: string): Promise<void> {
  if (!value.trim()) throw new Error('복사할 계좌 정보가 없어요.');
  if (!navigator.clipboard?.writeText)
    throw new Error('계좌를 복사하지 못했어요. 계좌 문구를 직접 선택해 복사해 주세요.');
  await navigator.clipboard.writeText(value);
}

import { getTutoringRecipients } from '@/apis/tutorings';
export type ShareRecipient = { participantId: number; label?: 'MOTHER' | 'FATHER' | 'GUARDIAN' };
export async function loadShareRecipients(
  id: number,
  signal: AbortSignal,
): Promise<ShareRecipient[]> {
  const recipients = await getTutoringRecipients(id, signal);
  if (!recipients.length) throw new Error('공유할 학부모가 연결되어 있지 않아요.');
  return recipients;
}
export function recipientLabel(v: ShareRecipient, index: number) {
  return v.label === 'MOTHER'
    ? '어머님'
    : v.label === 'FATHER'
      ? '아버님'
      : v.label === 'GUARDIAN'
        ? '보호자님'
        : `학부모 ${index + 1}`;
}

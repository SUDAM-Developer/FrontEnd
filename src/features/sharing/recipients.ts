import { getTutoringRecipients } from '@/apis/tutorings';
export type ShareRecipient = {
  participantId: number;
  role?: 'STUDENT';
  label?: 'MOTHER' | 'FATHER' | 'GUARDIAN';
};
export async function loadShareRecipients(
  id: number,
  signal: AbortSignal,
  includeStudent = false,
  requireAdultStudent = false,
): Promise<ShareRecipient[]> {
  const recipients = await getTutoringRecipients(id, signal, includeStudent, requireAdultStudent);
  if (!recipients.length) throw new Error('공유할 대상이 연결되어 있지 않아요.');
  return recipients;
}
export function recipientLabel(v: ShareRecipient, index: number) {
  if (v.role === 'STUDENT') return '학생';
  return v.label === 'MOTHER'
    ? '어머님'
    : v.label === 'FATHER'
      ? '아버님'
      : v.label === 'GUARDIAN'
        ? '보호자님'
        : `학부모 ${index + 1}`;
}

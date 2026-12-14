import { subscribeSession } from '@/apis/session';
import { getInvoices } from '@/apis/billing';
import { getReportDeliveries, getReport } from '@/apis/reports';
export type ShareRecipient = { participantId: number; label?: 'MOTHER' | 'FATHER' | 'GUARDIAN' };
const createdParents = new Map<number, ShareRecipient[]>();
subscribeSession(() => createdParents.clear());
export function rememberShareRecipients(
  id: number,
  participants: {
    participantId: number;
    role: 'PARENT' | 'STUDENT';
    label?: 'MOTHER' | 'FATHER' | 'GUARDIAN';
  }[],
) {
  createdParents.set(
    id,
    participants
      .filter((v) => v.role === 'PARENT')
      .map(({ participantId, label }) => ({ participantId, label })),
  );
}
export function clearShareRecipients() {
  createdParents.clear();
}
const unique = (items: ShareRecipient[]) =>
  Array.from(
    new Map(
      items
        .filter((v) => Number.isSafeInteger(v.participantId) && v.participantId > 0)
        .map((v) => [v.participantId, v]),
    ).values(),
  );
export async function loadShareRecipients(
  id: number,
  signal: AbortSignal,
): Promise<ShareRecipient[]> {
  const cached = createdParents.get(id);
  if (cached?.length) return unique(cached);
  const invoices = await getInvoices(signal).catch(() => null);
  const parents = unique(
    invoices?.items.filter((v) => v.tutoringId === id).flatMap((v) => v.parents ?? []) ?? [],
  );
  if (parents.length) return parents;
  const deliveries = await getReportDeliveries(signal);
  const report = deliveries.items.filter((v) => v.tutoringId === id).at(-1);
  if (report) {
    const detail = await getReport(String(report.reportId), signal);
    const list = unique(detail.parents ?? []);
    if (list.length) return list;
  }
  throw new Error(
    '공유할 학부모 정보를 조회할 수 없어요. 기존 과외의 참여자 조회 API 연결이 필요합니다.',
  );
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

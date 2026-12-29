export type ParentMakeupCandidate = {
  index: number;
  date: string;
  startTime: string;
  isExpired: boolean;
};
export type ParentMakeupData = {
  canceledDate: string;
  status: 'SENT' | 'SELECTED' | 'OTHER_DATE_REQUESTED';
  candidates: ParentMakeupCandidate[];
  selectedDate?: string | null;
  selectedStartTime?: string | null;
};
export type ParentMakeupAnswer =
  { choice: 'CANDIDATE'; candidateIndex: number } | { choice: 'OTHER_DATE' };
function dateValid(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    year >= 1900 &&
    year <= 2100 &&
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}
function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
export function parseParentMakeup(value: unknown): ParentMakeupData {
  const invalid = () => new Error('보강 정보를 확인하지 못했어요. 다시 시도해 주세요.');
  if (
    !object(value) ||
    !dateValid(value.canceledDate) ||
    !['SENT', 'SELECTED', 'OTHER_DATE_REQUESTED'].includes(String(value.status)) ||
    !Array.isArray(value.candidates) ||
    value.candidates.length > 3 ||
    (value.status === 'SENT' && !value.candidates.length)
  )
    throw invalid();
  const selectedDate = value.selectedDate ?? null;
  const selectedStartTime = value.selectedStartTime ?? null;
  if (
    (selectedDate !== null && !dateValid(selectedDate)) ||
    (selectedStartTime !== null &&
      (typeof selectedStartTime !== 'string' ||
        !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(selectedStartTime))) ||
    (selectedDate === null) !== (selectedStartTime === null)
  )
    throw invalid();
  const seen = new Set<number>();
  const candidates = value.candidates.map((item: unknown) => {
    if (
      !object(item) ||
      typeof item.index !== 'number' ||
      !Number.isInteger(item.index) ||
      item.index < 0 ||
      item.index > 2 ||
      seen.has(item.index) ||
      !dateValid(item.date) ||
      typeof item.startTime !== 'string' ||
      !/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?$/.test(item.startTime) ||
      typeof item.isExpired !== 'boolean'
    )
      throw invalid();
    seen.add(item.index);
    return {
      index: item.index,
      date: item.date,
      startTime: item.startTime.slice(0, 5),
      isExpired: item.isExpired,
    };
  });
  return {
    canceledDate: value.canceledDate,
    status: value.status as ParentMakeupData['status'],
    candidates,
    selectedDate,
    selectedStartTime,
  };
}
export function makeupPhase(data: ParentMakeupData) {
  if (data.status === 'SELECTED') return 'confirmed';
  if (data.status === 'OTHER_DATE_REQUESTED') return 'other-requested';
  return data.candidates.every((candidate) => candidate.isExpired) ? 'expired' : 'choices';
}
export function parentDateLabel(date: string, full = false) {
  const [year, month, day] = date.split('-').map(Number);
  const weekday = ['일', '월', '화', '수', '목', '금', '토'][
    new Date(Date.UTC(year, month - 1, day)).getUTCDay()
  ];
  return full ? `${month}월 ${day}일 (${weekday})` : `${month}/${day} (${weekday})`;
}
export function validAnswer(answer: ParentMakeupAnswer) {
  return (
    answer.choice === 'OTHER_DATE' ||
    (answer.choice === 'CANDIDATE' &&
      Number.isInteger(answer.candidateIndex) &&
      answer.candidateIndex >= 0 &&
      answer.candidateIndex <= 2)
  );
}

/** 후보를 추측하지 않고 서버가 반환한 최신 확정 시각만 표시합니다. */
export function confirmedMakeupNotice(data: ParentMakeupData, justConfirmed = false) {
  return {
    title: justConfirmed ? '보강 일정이 확정되었어요' : '이미 일정이 확정되었어요',
    description:
      data.selectedDate && data.selectedStartTime
        ? `${parentDateLabel(data.selectedDate, true)} ${data.selectedStartTime}`
        : '확정된 날짜와 시간을 현재 확인할 수 없어요.',
  };
}

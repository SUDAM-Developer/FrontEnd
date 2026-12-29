export type SentRecordStatus = 'sent' | 'viewed' | 'scheduled' | 'unsent';

export type SentRecord = {
  id: string;
  /** 종류. 예: 수업 시간 변경, 정산 리포트 · 교육비 안내 */
  title: string;
  /** 받는 사람. 예: 윤서아 어머님 */
  recipient: string;
  /** 아직 보내지 않아 방법이 정해지지 않았으면 없습니다. */
  channel?: 'kakao' | 'link' | 'app';
  status: SentRecordStatus;
  /** 한국 시각의 LocalDateTime 또는 오프셋이 포함된 시각. 모르면 없습니다. */
  at?: string;
};

export const supportedRecordStatuses: readonly SentRecordStatus[] = ['sent', 'viewed', 'unsent'];

export const channelLabel = { kakao: '카톡 공유', link: '링크 화면', app: '앱' };

/** empty 뒤에 '카톡이 없어요' 또는 '리포트가 없어요'를 붙입니다. */
export const sentRecordTabs: { status: SentRecordStatus; label: string; empty: string }[] = [
  { status: 'sent', label: '보냄', empty: '아직 보낸' },
  { status: 'viewed', label: '확인함', empty: '아직 확인한' },
  { status: 'scheduled', label: '예약됨', empty: '예약된' },
  { status: 'unsent', label: '발송 전', empty: '발송 전인' },
];

const parseTime = (value: string) =>
  new Date(/(?:Z|[+-]\d\d:\d\d)$/.test(value) ? value : `${value}+09:00`);

const timeOf = ({ at }: SentRecord) => (at ? parseTime(at).getTime() : 0);

/** 고른 상태의 기록만 최신순으로 정렬합니다. */
export const recordsOf = (records: SentRecord[], status: SentRecordStatus) =>
  records.filter((record) => record.status === status).sort((a, b) => timeOf(b) - timeOf(a));

/** 한국 시각으로 '오늘 오후 7:52', '9월 30일 오후 7:52'처럼 표시합니다. 다른 해는 연도를 붙입니다. */
export function formatRecordTime(value: string, now = new Date()) {
  const date = parseTime(value);
  if (!Number.isFinite(date.getTime())) return '';
  // 한국 시각을 UTC 필드로 읽습니다.
  const korea = (time: Date) => new Date(time.getTime() + 9 * 60 * 60 * 1000);
  const at = korea(date);
  const today = korea(now);
  const hour = at.getUTCHours();
  const minute = String(at.getUTCMinutes()).padStart(2, '0');
  const time = `${hour < 12 ? '오전' : '오후'} ${hour % 12 || 12}:${minute}`;
  if (at.toISOString().slice(0, 10) === today.toISOString().slice(0, 10)) return `오늘 ${time}`;
  const year = at.getUTCFullYear() === today.getUTCFullYear() ? '' : `${at.getUTCFullYear()}년 `;
  return `${year}${at.getUTCMonth() + 1}월 ${at.getUTCDate()}일 ${time}`;
}

import type { ParentMakeupData } from './makeupModel';
/** 날짜·이름·계획 내용은 시안 확인용입니다. 운영 링크 화면에는 사용하지 않습니다. */
export const parentMakeupPreviewData: ParentMakeupData = {
  canceledDate: '2026-10-02',
  status: 'SENT',
  candidates: [
    { index: 0, date: '2026-10-25', startTime: '14:00', isExpired: false },
    { index: 1, date: '2026-10-26', startTime: '14:00', isExpired: false },
    { index: 2, date: '2026-10-28', startTime: '20:00', isExpired: false },
  ],
};

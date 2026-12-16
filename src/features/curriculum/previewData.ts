import type { CurriculumDraft } from './draft';

/** 시안에 그려진 예시 초안입니다. 초안 API가 생기기 전까지 화면 비교에만 사용합니다. */
export const curriculumDraftPreview: CurriculumDraft = {
  tag: '박도윤 · 중2 수학',
  title: '중위권 → 12월 기말고사 내신 대비',
  summary: '3개월 · 주 2회 · 1회 90분 · 총 24회',
  stages: [
    {
      weeks: '1 ~ 2주',
      title: '진단과 개념',
      description: '진단 테스트로 약한 단원 찾기,\n시험 범위 개념 정리',
    },
    { weeks: '3 ~ 7주', title: '유형 훈련', description: '쎈 중2 단원별 유형, 오답 노트' },
    { weeks: '8 ~ 10주', title: '기출과 서술형', description: '학교 기출 3개년, 서술형 답안 쓰기' },
    {
      weeks: '11 ~ 12주',
      title: '12월 기말고사 직전',
      description: '실전 모의 2회, 실수 유형 점검',
    },
  ],
  timeline: [
    { label: '숙제 확인', minutes: 10 },
    { label: '개념', minutes: 30 },
    { label: '문제 풀이', minutes: 35 },
    { label: '정리 · 오답', minutes: 15 },
  ],
  schedule: [
    { label: '요일 · 시간', value: '수 · 토  18:00 ~ 19:30' },
    { label: '정산', value: '8회차마다 · 선불' },
  ],
  memoReflect: '12월 기말고사까지 남은 기간에 맞춰 진도를 거꾸로 구성했어요',
};

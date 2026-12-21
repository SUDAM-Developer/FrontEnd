import type { IntroductionDiagnosis } from './types';
/** 전달된 시안의 표시 확인용 데이터입니다. 운영 경로와 실제 계정 데이터로 사용하지 않습니다. */
export const diagnosisPreviewData: IntroductionDiagnosis = {
  profileLabel: '이화여대 영어교육과 · 영어 · 고등학생',
  comparisonLabel: '인기 선생님 소개서 N건과 비교해 봤어요',
  inputCount: 5,
  estimatedCharacters: 1600,
  price: 12900,
  benefit: '커리큘럼 이용권도 함께 · 학생 문의가 오면 1개월 안에 사용, 연장 1회',
  sections: [
    { id: 'headline', title: '한 줄 소개', usageLabel: 'N건 중 49%가 쓴 칸', status: 'written' },
    { id: 'teacher', title: '선생님 소개', usageLabel: 'N건 중 70%가 쓴 칸', status: 'written' },
    { id: 'lesson', title: '수업 방식', usageLabel: 'N건 중 74%가 쓴 칸', status: 'written' },
    { id: 'student', title: '잘 맞는 학생', usageLabel: 'N건 중 34%가 쓴 칸', status: 'written' },
    {
      id: 'curriculum',
      title: '커리큘럼 · 교재',
      usageLabel: 'N건 중 70%가 쓴 칸',
      status: 'suggested',
    },
    {
      id: 'management',
      title: '관리 방식',
      usageLabel: 'N건 중 70%가 쓴 칸',
      status: 'suggested',
      previewNote: '선택한 강점인 숙제 · 오답 관리를 반영했어요',
      previewHighlight: '숙제 · 오답 관리',
      previewText:
        '숙제는 다음 수업 첫 10분에 함께 확인하고, 틀린 문제는 유형별로 모아 다시 풀게 합니다. 매 수업이 끝나면 오늘 진도와 숙제를 학부모님께 카톡으로 정리해 보내드립니다.',
    },
    {
      id: 'experience',
      title: '성과 · 내 경험',
      usageLabel: 'N건 중 70%가 쓴 칸',
      status: 'optional',
    },
    {
      id: 'consultation',
      title: '수업 안내 · 상담',
      usageLabel: 'N건 중 84%가 쓴 칸',
      status: 'suggested',
    },
  ],
};

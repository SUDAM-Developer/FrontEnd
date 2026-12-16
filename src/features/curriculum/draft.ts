export type CurriculumStage = { weeks: string; title: string; description: string };

/** 타임라인 막대 색은 위에서부터 차례로 파랑 300·600·500·100 입니다. */
export type TimelineSegment = { label: string; minutes: number };

export type CurriculumDraft = {
  tag: string;
  title: string;
  summary: string;
  stages: CurriculumStage[];
  timeline: TimelineSegment[];
  schedule: { label: string; value: string }[];
  memoReflect: string;
};

export const totalMinutes = (timeline: readonly TimelineSegment[]) =>
  timeline.reduce((sum, segment) => sum + segment.minutes, 0);

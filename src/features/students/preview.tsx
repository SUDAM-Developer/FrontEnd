import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { CAN_PREVIEW } from '@/config/review';
import { MainNavigation } from '@/features/main/MainTabBar';
import { StudentsScreen } from './StudentsScreen';
import type { StudentsData, StudentsState } from './types';

const sample: StudentsData = {
  drafts: [
    { id: 'draft-1', studentName: '이도윤', description: '고1 · 영어', status: 'pending' },
    { id: 'draft-2', studentName: '이도윤', status: 'approved' },
  ],
  ended: [{ id: 'ended-1', name: '박도윤' }],
  students: [
    {
      id: 'student-1',
      name: '윤서아',
      description: '고1 · 영어',
      schedules: ['월 · 수 · 금 18:00'],
      completedSessions: 7,
      totalSessions: 8,
      parentAccepted: true,
    },
  ],
};

const states: Record<string, StudentsState> = {
  loading: { status: 'loading' },
  error: { status: 'error', message: '연결이 불안정해요. 다시 시도해 주세요.' },
  empty: { status: 'ready', data: { drafts: [], students: [], ended: [] } },
  active: { status: 'ready', data: { ...sample, drafts: [] } },
  long: {
    status: 'ready',
    data: {
      drafts: [{ ...sample.drafts[0], status: 'rejected' }],
      ended: sample.ended,
      students: [
        {
          ...sample.students[0],
          name: '가나다라마바사아자차',
          description: '초등학교 6학년 · 영어 · 수학 · 국어 · 과학',
          schedules: ['월 · 수 18:00', '토 10:30'],
          parentAccepted: false,
        },
      ],
    },
  },
};

/** 시안 확인용 화면입니다. 실제 학생을 조회하지 않습니다. */
export function StudentsPreview() {
  const { state, grouping } = useLocalSearchParams<{ state?: string; grouping?: string }>();
  if (!CAN_PREVIEW) return <Redirect href="/students" />;
  return (
    <View style={s.page}>
      <View style={s.phone}>
        <StudentsScreen
          state={states[state ?? ''] ?? { status: 'ready', data: sample }}
          grouping={grouping === 'status' ? 'status' : 'origin'}
        />
        <MainNavigation active="students" onSelect={() => router.push('/students')} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, alignItems: 'center', backgroundColor: '#f3f4f7' },
  phone: { flex: 1, width: '100%', maxWidth: 440 },
});

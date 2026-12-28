import { useCallback } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getStudentLink } from '@/apis/studentLink';
import { useApiResource } from '@/hooks/useApiResource';
import { ParentLinkState } from '@/features/parent-links/ParentLinkState';
import { publicStyles as s } from '@/features/parent-links/PublicSections';

const eventLabels: Record<string, string> = {
  EXAM: '시험',
  TEXTBOOK_FEE: '교재비',
  BIRTHDAY: '생일',
  CONSULT: '상담',
  ETC: '일정',
};

export function StudentTutoringLink() {
  const params = useLocalSearchParams<{ token?: string }>();
  const token = typeof params.token === 'string' ? params.token : '';
  return <Content key={token} token={token} />;
}
function Content({ token }: { token: string }) {
  const { state, retry } = useApiResource(
    useCallback((signal) => getStudentLink(token, signal), [token]),
  );

  if (state.status === 'error') return <ParentLinkState message={state.message} onRetry={retry} />;

  if (state.status === 'loading')
    return (
      <SafeAreaView style={s.safe}>
        <Text role="status" style={s.text}>
          학생 수업 안내를 불러오는 중이에요.
        </Text>
      </SafeAreaView>
    );

  const { header, upcoming, tutoringStatus } = state.data;
  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.content}>
        <Text role="heading" style={s.title}>
          학생 수업 안내
        </Text>
        <View style={s.card}>
          <Text style={s.heading}>{header.studentName} 학생</Text>
          <Text style={s.text}>
            {header.teacherName} 선생님 · {header.subjects}
          </Text>
        </View>
        {tutoringStatus === 'ENDED' && <Text style={s.note}>종료된 과외의 안내입니다.</Text>}
        <Text role="heading" style={s.heading}>
          다가오는 수업과 일정
        </Text>
        <View style={s.card}>
          {upcoming.length ? (
            upcoming.map((item, index) => {
              const label =
                item.type === 'MAKEUP'
                  ? '보강'
                  : item.type === 'SHARED_EVENT'
                    ? (eventLabels[item.category ?? ''] ?? '공유 일정')
                    : '수업';
              return (
                <Text key={index} style={s.text}>
                  {[item.date, item.startTime?.slice(0, 5), label].filter(Boolean).join(' · ')}
                </Text>
              );
            })
          ) : (
            <Text style={s.text}>다가오는 수업이나 일정이 없어요.</Text>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

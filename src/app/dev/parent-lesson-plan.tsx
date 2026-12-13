import { Redirect, useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';
import { CAN_PREVIEW } from '@/config/review';
import { LessonPlanScreen } from '@/features/parent-links/LessonPlanScreen';
export default function Screen() {
  const { updated } = useLocalSearchParams<{ updated?: string }>();
  if (!CAN_PREVIEW) return <Redirect href="/home" />;
  return (
    <View style={{ flex: 1, alignItems: 'center', backgroundColor: '#F3F4F7' }}>
      <View style={{ flex: 1, width: '100%', maxWidth: 390 }}>
        <Text
          style={{
            fontSize: 10,
            lineHeight: 18,
            color: '#575A67',
            textAlign: 'center',
            backgroundColor: '#FFF8E9',
          }}
        >
          학부모 계획서 미리보기 · 실제 계획서 조회가 아닙니다
        </Text>
        <LessonPlanScreen
          data={{
            updated: updated !== '0',
            periodLabel: '2026.11.10 ~ 2026.12.10',
            steps: [
              { id: '1', title: '개념 익히기', description: '미적분 개념 익히기' },
              { id: '2', title: '응용하기', description: '어쩌고' },
              { id: '3', title: '심화 풀이', description: '난이도 상 문제 풀기' },
            ],
            textbooks: [
              { id: '1', name: '수능특강 수학', start: '2강', end: '5강' },
              { id: '2', name: '개념원리 미적분 1', start: '3강', end: '9강' },
            ],
            teacherIntroduction:
              '이화여대 영어교육과 재학 중입니다. 고등학교 때 영어는 내신과 모의고사 모두 1등급을 유지했습니다.',
          }}
        />
      </View>
    </View>
  );
}

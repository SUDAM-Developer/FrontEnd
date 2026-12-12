import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
export type ParentLessonPlan = {
  updated: boolean;
  periodLabel: string;
  steps: { id: string; title: string; description: string }[];
  textbooks: { id: string; name: string; start: string; end: string }[];
  teacherIntroduction: string;
};
export function LessonPlanScreen({ data }: { data: ParentLessonPlan }) {
  return (
    <SafeAreaView edges={['top']} style={s.safe}>
      <ScrollView contentContainerStyle={s.content}>
        <Text role="heading" style={s.title}>
          수업 계획서
        </Text>
        {data.updated && (
          <View style={s.notice}>
            <Text style={s.noticeText}>선생님이 계획을 수정했어요.</Text>
          </View>
        )}
        <Text style={s.label}>기간</Text>
        <View style={s.period}>
          <Text style={s.text}>{data.periodLabel}</Text>
        </View>
        <Text role="heading" style={s.label}>
          단계별 목표
        </Text>
        <View style={s.steps}>
          {data.steps.map((step, index) => (
            <View key={step.id} style={[s.step, index > 0 && s.border]}>
              <View style={s.number}>
                <Text style={s.numberText}>{index + 1}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.stepTitle}>{step.title}</Text>
                <Text style={s.description}>{step.description}</Text>
              </View>
            </View>
          ))}
        </View>
        <View role="table" accessibilityLabel="교재 진도" style={s.table}>
          <View role="row" style={s.row}>
            <Text role="columnheader" style={[s.tableHeading, s.bookName]}>
              교재
            </Text>
            <Text role="columnheader" style={s.cell}>
              시작
            </Text>
            <Text role="columnheader" style={s.cell}>
              완료
            </Text>
          </View>
          {data.textbooks.map((book) => (
            <View role="row" key={book.id} style={[s.row, s.border]}>
              <Text role="cell" style={[s.bookName, s.bookTitle]}>
                {book.name}
              </Text>
              <Text role="cell" style={s.cell}>
                {book.start}
              </Text>
              <Text role="cell" style={[s.cell, s.end]}>
                {book.end}
              </Text>
            </View>
          ))}
        </View>
        <Text role="heading" style={s.label}>
          선생님 소개
        </Text>
        <View style={s.teacher}>
          <Text selectable style={s.text}>
            {data.teacherIntroduction}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFF' },
  content: { padding: 24, paddingBottom: 40 },
  title: { fontSize: 20, lineHeight: 28, fontWeight: '700', color: '#0F1117', marginBottom: 20 },
  notice: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#EBF6FF',
    borderRadius: 3,
  },
  noticeText: { fontSize: 12, lineHeight: 16, color: '#219BFF' },
  label: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
    color: '#383B46',
    marginTop: 24,
    marginBottom: 8,
    paddingHorizontal: 8,
  },
  period: {
    minHeight: 52,
    padding: 16,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E8EBF3',
    borderRadius: 3,
    backgroundColor: '#FBFBFF',
  },
  text: { fontSize: 12, lineHeight: 18, color: '#2D303D' },
  steps: {
    backgroundColor: '#EBF6FF',
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    overflow: 'hidden',
  },
  step: {
    minHeight: 73,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  border: { borderTopWidth: 1, borderTopColor: '#E8EBF3' },
  number: {
    width: 24,
    height: 24,
    backgroundColor: '#D6EDFF',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberText: { fontSize: 12, color: '#0070EF' },
  stepTitle: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: '#0F1117' },
  description: { fontSize: 12, lineHeight: 18, color: '#383B46', marginTop: 4 },
  table: {
    backgroundColor: '#FBFBFF',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginTop: 20,
  },
  row: { minHeight: 44, flexDirection: 'row', alignItems: 'center', paddingVertical: 10, gap: 8 },
  tableHeading: { fontSize: 13, lineHeight: 20, color: '#383B46', fontWeight: '600' },
  bookName: { flex: 1 },
  bookTitle: { fontSize: 14, lineHeight: 20, color: '#0F1117', fontWeight: '600' },
  cell: { width: 48, textAlign: 'center', fontSize: 14, lineHeight: 20, color: '#383B46' },
  end: { color: '#0070EF', fontWeight: '600' },
  teacher: {
    borderWidth: 1,
    borderColor: '#E8EBF3',
    borderRadius: 3,
    padding: 16,
    backgroundColor: '#FBFBFF',
  },
});

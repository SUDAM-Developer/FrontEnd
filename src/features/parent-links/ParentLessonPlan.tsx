import { StyleSheet, Text, View } from 'react-native';
import { semantic } from '@/styles/colors';
import { typography } from '@/styles/typography';
import { publicStyles } from './PublicSections';
import type { ParentTutoring } from './publicModel';

export function ParentLessonPlan({
  plan,
  books,
}: {
  plan: NonNullable<ParentTutoring['plan']>;
  books: ParentTutoring['info']['textbooks'];
}) {
  const stages = [...plan.stages].sort((a, b) => a.sortOrder - b.sortOrder);
  const textbooks = [
    { role: '주교재', name: plan.textbooks.main },
    { role: '부교재', name: plan.textbooks.sub },
  ].filter(({ name }) => name !== null);

  return (
    <>
      {plan.editedAt && (
        <Text role="status" style={[publicStyles.note, s.notice]}>
          선생님이 계획을 수정했어요.
        </Text>
      )}
      <View style={s.section}>
        <Text role="heading" style={s.label}>
          기간
        </Text>
        <View style={s.field}>
          <Text style={s.fieldText}>{plan.periodLabel}</Text>
        </View>
      </View>
      {stages.length > 0 && (
        <View style={s.section}>
          <Text role="heading" style={s.label}>
            단계별 목표
          </Text>
          <View style={s.stages}>
            {stages.map((stage, index) => (
              <View key={stage.sortOrder} style={[s.stage, index > 0 && s.divider]}>
                <Text style={[publicStyles.note, s.badge]}>{index + 1}</Text>
                <View style={s.stageDetail}>
                  <Text style={s.stageTitle}>{stage.name}</Text>
                  <Text style={s.stageContent}>{stage.content}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      )}
      {textbooks.length > 0 && (
        <View style={publicStyles.card}>
          <View style={s.book}>
            <Text role="heading" style={[publicStyles.heading, s.stageDetail]}>
              교재
            </Text>
            <Text style={[publicStyles.text, s.position]}>시작</Text>
            <Text style={[publicStyles.text, s.position]}>완료</Text>
          </View>
          {textbooks.map(({ role, name }) => (
            <View key={role} style={s.book}>
              <Text style={[publicStyles.text, s.stageDetail]}>{name}</Text>
              <Text style={[publicStyles.text, s.position]}>
                {books.find((book) => book.name === name)?.start ?? '—'}
              </Text>
              <Text
                style={[publicStyles.text, s.position]}
                accessibilityLabel="완료 진도 정보 없음"
              >
                —
              </Text>
            </View>
          ))}
        </View>
      )}
      {plan.teacherIntro && (
        <View style={s.section}>
          <Text role="heading" style={s.label}>
            선생님 소개
          </Text>
          <View style={s.field}>
            <Text style={s.fieldText}>{plan.teacherIntro}</Text>
          </View>
        </View>
      )}
    </>
  );
}

const s = StyleSheet.create({
  section: { gap: 8 },
  label: {
    ...typography.body[5].semiBold,
    color: semantic.text.default.neutral,
    paddingHorizontal: 8,
  },
  fieldText: { ...typography.body[5].medium, color: semantic.text.default.normal },
  stageTitle: { ...typography.body[3].bold, color: semantic.text.default.strong },
  stageContent: { ...typography.caption[1].medium, color: semantic.text.default.neutral },
  notice: { backgroundColor: semantic.surface.focused, borderRadius: 4, padding: 12 },
  field: {
    padding: 16,
    gap: 4,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: semantic.border.default,
    backgroundColor: semantic.surface.subtle,
  },
  stages: { borderRadius: 8, backgroundColor: semantic.surface.focused },
  stage: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 16 },
  divider: { borderTopWidth: 1, borderColor: semantic.border.default },
  badge: {
    width: 24,
    lineHeight: 24,
    textAlign: 'center',
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: semantic.surface.brand,
  },
  stageDetail: { flex: 1, gap: 4 },
  book: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  position: { width: 48, textAlign: 'right' },
});

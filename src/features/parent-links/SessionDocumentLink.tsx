import { useCallback, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getSessionDocument } from '@/apis/sessionDocuments';
import { useApiResource } from '@/hooks/useApiResource';
import { ApiState } from '@/components/ApiState';
import { ActionButton } from '@/components/ActionButton';
import { semantic } from '@/styles/colors';
import { typography } from '@/styles/typography';
import { givenName } from '@/features/report/types';
import { parentDateLabel } from './makeupModel';
import { ParentLinkState } from './ParentLinkState';
import type { LessonUpdate, SessionHomework, SessionProgress } from './sessionDocumentModel';
export function SessionDocumentLink({
  kind,
  audience = 'parent',
}: {
  kind: 'lesson-update' | 'homework';
  audience?: 'parent' | 'student';
}) {
  const params = useLocalSearchParams<{ token?: string; sessionId?: string }>();
  const token = typeof params.token === 'string' ? params.token : '',
    id = typeof params.sessionId === 'string' ? params.sessionId : '';
  return (
    <Content
      key={`${audience}:${token}:${id}:${kind}`}
      token={token}
      id={id}
      kind={kind}
      audience={audience}
    />
  );
}
function Content({
  token,
  id,
  kind,
  audience,
}: {
  token: string;
  id: string;
  kind: 'lesson-update' | 'homework';
  audience: 'parent' | 'student';
}) {
  const { state, retry } = useApiResource(
    useCallback(
      (signal) => getSessionDocument(token, id, kind, audience, signal),
      [token, id, kind, audience],
    ),
  );
  if (state.status === 'error') return <ParentLinkState message={state.message} onRetry={retry} />;
  if (state.status === 'loading') return <ApiState />;
  return <SessionDocumentScreen key={`${token}:${id}:${kind}`} document={state.data} />;
}
export function SessionDocumentScreen({
  document,
}: {
  document:
    { kind: 'lesson-update'; data: LessonUpdate } | { kind: 'homework'; data: SessionHomework };
}) {
  const [confirmed, setConfirmed] = useState(false),
    { data } = document;
  return (
    <SafeAreaView style={s.safe}>
      <View style={s.phone}>
        <ScrollView contentContainerStyle={s.content}>
          <Text role="heading" style={s.header}>
            {document.kind === 'lesson-update' ? '수업 근황' : '다음 숙제'}
          </Text>
          <View style={s.band} />
          {document.kind === 'lesson-update' ? (
            <>
              <View style={[s.section, s.overview]}>
                <Text role="heading" style={s.title}>
                  {givenName(document.data.studentName)}의 오늘 수업을 알려드려요
                </Text>
                <Text style={s.text}>
                  {parentDateLabel(data.date, true)} 수업 · {data.teacherName} 선생님
                </Text>
                <View style={s.stats}>
                  {[
                    [
                      '수업 현황',
                      `${document.data.cycle.noInCycle}/${document.data.cycle.settlementSessionCount}`,
                    ],
                    [
                      '이해도',
                      document.data.understanding
                        ? { HIGH: '상', MEDIUM: '중', LOW: '하' }[document.data.understanding]
                        : '—',
                    ],
                    [
                      '지난 숙제',
                      document.data.previousHomeworkResult
                        ? { DONE: '완료', PARTIAL: '일부', NOT_DONE: '안함' }[
                            document.data.previousHomeworkResult
                          ]
                        : '미평가',
                    ],
                  ].map(([label, value]) => (
                    <View key={label} style={s.stat}>
                      <Text style={s.statLabel}>{label}</Text>
                      <View style={s.statLine} />
                      <Text style={s.statValue}>{value}</Text>
                    </View>
                  ))}
                </View>
              </View>
              <View style={s.band} />
              <Section title="오늘 진도">
                <Progress rows={document.data.progress} />
              </Section>
              <Section title="다음 숙제">
                <Text selectable style={s.text}>
                  {data.nextHomework ?? '등록된 다음 숙제가 없어요.'}
                </Text>
              </Section>
              {document.data.recentUpdates.length > 0 && (
                <Section title="지난 근황">
                  {document.data.recentUpdates.slice(0, 3).map((item, i) => (
                    <View key={`${item.date}:${i}`} style={[s.historyRow, i > 0 && s.rule]}>
                      <Text style={s.bookName}>{parentDateLabel(item.date, true)}</Text>
                      <View style={s.historyProgress}>
                        {item.progress.map((v, index) => (
                          <Text key={index} style={s.brand}>
                            {item.progress.length > 1 ? `${v.textbookName} · ` : ''}
                            {v.endLabel}
                          </Text>
                        ))}
                      </View>
                    </View>
                  ))}
                </Section>
              )}
            </>
          ) : (
            <>
              <View style={s.section}>
                <Text style={s.text}>
                  {parentDateLabel(data.date, true)} 수업 · {data.teacherName} 선생님
                </Text>
              </View>
              <Section title="교재">
                {(data as SessionHomework).textbooks.length ? (
                  (data as SessionHomework).textbooks.map((book, i) => (
                    <Text key={i} style={s.bookName}>
                      {book}
                    </Text>
                  ))
                ) : (
                  <Text style={s.text}>등록된 교재가 없어요.</Text>
                )}
              </Section>
              <Section title="다음 숙제">
                <Text selectable style={s.text}>
                  {data.nextHomework ?? '등록된 다음 숙제가 없어요.'}
                </Text>
              </Section>
            </>
          )}
          <View style={s.footer}>
            <ActionButton
              label="확인했어요"
              fullWidth
              disabled={confirmed}
              onPress={() => setConfirmed(true)}
            />
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={s.section}>
      <Text role="heading" style={s.label}>
        {title}
      </Text>
      <View style={s.card}>{children}</View>
    </View>
  );
}
function Progress({ rows }: { rows: SessionProgress[] }) {
  return (
    <>
      <View style={s.historyRow}>
        <Text style={[s.text, s.grow]}>교재</Text>
        <Text style={s.text}>완료</Text>
      </View>
      {rows.length ? (
        rows.map((v, i) => (
          <View key={i} style={[s.historyRow, s.rule]}>
            <Text style={[s.bookName, s.grow]}>{v.textbookName}</Text>
            <Text style={s.brand}>{v.endLabel}</Text>
          </View>
        ))
      ) : (
        <Text style={s.text}>기록된 진도가 없어요.</Text>
      )}
    </>
  );
}
const s = StyleSheet.create({
  safe: { flex: 1, alignItems: 'center', backgroundColor: semantic.surface.input },
  phone: { flex: 1, width: '100%', maxWidth: 440 },
  content: { flexGrow: 1, paddingBottom: 20, gap: 20 },
  header: {
    ...typography.heading[1].bold,
    color: semantic.text.default.strong,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  band: { height: 12, marginVertical: -8, backgroundColor: semantic.surface.default },
  overview: { gap: 4 },
  statLabel: { ...typography.body[5].semiBold, color: semantic.text.default.neutral },
  section: { paddingHorizontal: 24, gap: 8 },
  title: { ...typography.heading[1].bold, color: semantic.text.default.normal },
  text: { ...typography.body[4].medium, color: semantic.text.default.normal },
  stats: { flexDirection: 'row', gap: 12, marginTop: 12 },
  stat: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: semantic.surface.focused,
    borderRadius: 4,
    alignItems: 'center',
    gap: 8,
  },
  statLine: { height: 0.5, backgroundColor: semantic.border.focused, width: '100%' },
  statValue: { ...typography.body[1].bold, color: semantic.text.brand.assistive },
  label: {
    ...typography.body[4].semiBold,
    color: semantic.text.default.neutral,
    paddingHorizontal: 8,
  },
  card: {
    paddingHorizontal: 16,
    paddingVertical: 20,
    gap: 12,
    borderRadius: 8,
    backgroundColor: semantic.surface.subtle,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  rule: { borderTopWidth: 0.5, borderColor: semantic.border.default, paddingTop: 12 },
  bookName: { ...typography.body[4].semiBold, color: semantic.text.default.strong, flexShrink: 1 },
  grow: { flex: 1 },
  brand: { ...typography.body[4].semiBold, color: semantic.text.brand.assistive },
  historyProgress: { alignItems: 'flex-end', flexShrink: 1 },
  footer: { marginTop: 'auto', paddingHorizontal: 24, paddingTop: 40 },
});

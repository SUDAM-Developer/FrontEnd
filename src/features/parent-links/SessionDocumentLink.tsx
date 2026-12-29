import { useCallback, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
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
import { PublicDivider, PublicDocumentFrame, PublicDocumentHero } from './PublicDocumentFrame';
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
  const { width } = useWindowDimensions();
  const dateDetail = `${parentDateLabel(data.date, true)} 수업 · ${data.teacherName} 선생님`;
  return (
    <PublicDocumentFrame
      title={document.kind === 'lesson-update' ? '수업 근황' : '다음 숙제 안내'}
      footer={
        <ActionButton
          label="확인했어요"
          fullWidth
          disabled={confirmed}
          onPress={() => setConfirmed(true)}
        />
      }
    >
      {document.kind === 'lesson-update' ? (
        <>
          <View style={s.overview}>
            <View style={s.introText}>
              <Text role="heading" style={s.title}>
                {givenName(document.data.studentName)}의 오늘 수업을 알려드려요
              </Text>
              <Text style={s.dateText}>{dateDetail}</Text>
            </View>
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
                <View key={label} style={[s.stat, width < 360 && s.compactStat]}>
                  <Text style={s.statLabel}>{label}</Text>
                  <View style={s.statLine} />
                  <Text style={s.statValue}>{value}</Text>
                </View>
              ))}
            </View>
          </View>
          <PublicDivider />
          <View style={s.sections}>
            <Section title="오늘 진도" table>
              <Progress rows={document.data.progress} />
            </Section>
            <Section title="다음 숙제">
              <Text selectable style={s.text}>
                {data.nextHomework ?? '등록된 다음 숙제가 없어요.'}
              </Text>
            </Section>
            {/* observationMemo는 선생님 전용이며 공개 근황에는 포함하지 않습니다. */}
            <Section title="선생님 코멘트">
              <Text style={s.text}>공개된 코멘트가 없어요.</Text>
            </Section>
            {document.data.recentUpdates.length > 0 && (
              <Section title="지난 근황" table>
                {document.data.recentUpdates.slice(0, 3).map((item, i) => (
                  <View key={`${item.date}:${i}`} style={[s.historyRow, i > 0 && s.rule]}>
                    <Text style={[s.bookName, s.grow]}>{parentDateLabel(item.date, true)}</Text>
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
          </View>
        </>
      ) : (
        <>
          <PublicDocumentHero
            graphic="finished"
            title="다음 수업까지 할 숙제예요"
            details={[dateDetail]}
          />
          <View style={[s.sections, s.homeworkSections]}>
            <Section title="교재">
              {(data as SessionHomework).textbooks.length ? (
                (data as SessionHomework).textbooks.map((book, i) => (
                  <Text key={i} style={s.text}>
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
          </View>
        </>
      )}
    </PublicDocumentFrame>
  );
}
function Section({
  title,
  children,
  table = false,
}: {
  title: string;
  children: React.ReactNode;
  table?: boolean;
}) {
  return (
    <View style={s.section}>
      <Text role="heading" style={s.label}>
        {title}
      </Text>
      <View style={table ? s.tableCard : s.inputCard}>{children}</View>
    </View>
  );
}

function Progress({ rows }: { rows: SessionProgress[] }) {
  return (
    <>
      <View style={s.historyRow}>
        <Text style={[s.tableLabel, s.grow]}>교재</Text>
        <Text style={s.tableLabel}>완료</Text>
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
  overview: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 20, gap: 16 },
  introText: { gap: 4 },
  title: { ...typography.heading[1].bold, color: semantic.text.default.normal },
  dateText: { ...typography.body[4].medium, color: semantic.text.default.neutral },
  text: { ...typography.body[5].medium, color: semantic.text.default.normal },
  sections: { paddingHorizontal: 24, paddingTop: 20, paddingBottom: 32, gap: 20 },
  homeworkSections: { paddingTop: 28 },
  statLabel: {
    ...typography.body[5].semiBold,
    color: semantic.text.default.neutral,
    textAlign: 'center',
  },
  section: { gap: 8 },
  stats: { flexDirection: 'row', gap: 12 },
  stat: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: semantic.surface.focused,
    borderRadius: 4,
    alignItems: 'center',
    gap: 8,
  },
  compactStat: { paddingHorizontal: 8 },
  statLine: { height: 0.5, backgroundColor: semantic.border.focused, width: '100%' },
  statValue: {
    ...typography.body[1].bold,
    color: semantic.text.brand.assistive,
    textAlign: 'center',
  },
  label: {
    ...typography.body[4].semiBold,
    color: semantic.text.default.neutral,
    paddingHorizontal: 8,
  },
  tableCard: {
    paddingHorizontal: 16,
    paddingVertical: 20,
    gap: 12,
    borderRadius: 8,
    backgroundColor: semantic.surface.subtle,
  },
  inputCard: { padding: 16, gap: 8, borderRadius: 4, backgroundColor: semantic.surface.subtle },
  tableLabel: { ...typography.body[4].semiBold, color: semantic.text.default.neutral },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  rule: { borderTopWidth: 0.5, borderColor: semantic.border.default, paddingTop: 12 },
  bookName: { ...typography.body[3].semiBold, color: semantic.text.default.strong, flexShrink: 1 },
  grow: { flex: 1 },
  brand: {
    ...typography.body[3].bold,
    color: semantic.text.brand.assistive,
    flexShrink: 1,
    textAlign: 'right',
  },
  historyProgress: { alignItems: 'flex-end', flexShrink: 1 },
});

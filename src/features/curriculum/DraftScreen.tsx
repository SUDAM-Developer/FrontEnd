import arrowBackImage from '../../../assets/images/arrow_back.svg';
import { Fragment } from 'react';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomDim } from '@/components/BottomDim';
import { AiDraftTag } from '@/components/AiDraftTag';
import { Chip } from '@/components/Chip';
import { TextInput } from '@/components/TextInput';
import { unitLabels } from '@/features/student-detail/model';
import { primitive, semantic } from '@/styles/colors';
import { gap, lineWeight, padding, radius, unit } from '@/styles/measurement';
import { lineHeight, typography } from '@/styles/typography';
import type { Curriculum } from './apiModel';

const { blue } = primitive;
/** 타임라인 막대·범례 색. 시안 순서대로 파랑 300·600·500·100 입니다. */
const timelineColors = [blue[300], blue[600], blue[500], blue[100]];

type Props = {
  data: Curriculum;
  /** 계획을 고치는 중이면 단계별 내용(키: sortOrder), 아니면 null 입니다. */
  edits: Record<number, string> | null;
  /** 저장·생성 요청 중에는 누를 수 없습니다. */
  pending?: boolean;
  onBack: () => void;
  onSelectTextbook: (textbookId: number) => void;
  onStartEdit: () => void;
  onChangeStage: (sortOrder: number, content: string) => void;
  onFinishEdit: () => void;
  /** 생성이 끝나지 않았을 때 본문 대신 보여 줍니다. */
  status?: ReactNode;
  /** 화면 아래에 고정하는 버튼과 안내 */
  footer?: ReactNode;
  /** 토스트·확인 창 */
  children?: ReactNode;
};

/** T-27 커리큘럼 초안 */
export function DraftScreen({
  data,
  edits,
  pending = false,
  onBack,
  onSelectTextbook,
  onStartEdit,
  onChangeStage,
  onFinishEdit,
  status,
  footer,
  children,
}: Props) {
  const editing = edits !== null;
  const mainBooks = data.textbooks.filter((book) => book.role === 'MAIN_CANDIDATE');
  // 서버는 진도 단위를 코드로 줍니다. 직접 입력(CUSTOM)은 이름이 없어 줄을 만들지 않습니다.
  const unitName = unitLabels[data.progressUnit] ?? data.progressUnit;
  const bookRows = [
    ...data.textbooks
      .filter((book) => book.role === 'SUB')
      .map((book) => ({ label: '부교재', value: book.name })),
    ...(unitName ? [{ label: '진도 단위', value: unitName }] : []),
  ];
  const { suggestion } = data;

  return (
    <SafeAreaView edges={['top', 'bottom']} style={s.safe}>
      <View style={s.phone}>
        <View style={s.navBar}>
          <Pressable role="button" accessibilityLabel="뒤로 가기" onPress={onBack} hitSlop={8}>
            <Image source={arrowBackImage} style={s.icon} />
          </Pressable>
          <Text role="heading" style={s.title}>
            커리큘럼 초안
          </Text>
          <View style={s.icon} />
        </View>

        <ScrollView
          style={s.scroll}
          contentContainerStyle={s.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <View style={s.summaryBlock}>
            <View style={s.intro}>
              <View style={s.tag}>
                <Text style={s.tagText}>
                  {`${data.studentName} · ${data.gradeLabel} ${data.subjectName}`}
                </Text>
              </View>
              <View style={s.headline}>
                <Text role="heading" style={s.heading}>
                  {data.goalLine}
                </Text>
                <Text style={s.summary}>
                  {`${data.periodLabel} · ${data.frequencyLabel} · 1회 ${data.minutesPerLesson}분 · 총 ${data.totalLessons}회`}
                </Text>
              </View>
              {data.isAiDraft ? (
                <View style={s.notice}>
                  <Text style={s.noticeText}>
                    비슷한 학생 사례를 바탕으로 만든 초안이에요. 고친 내용은 과외 만들기에 그대로
                    들어가요.
                  </Text>
                </View>
              ) : null}
            </View>
            <View style={s.band} />
          </View>

          {status ? (
            <View style={s.sections}>{status}</View>
          ) : (
            <View style={s.sections}>
              <Section title="교재">
                <View style={s.card}>
                  <View style={s.mainBooks}>
                    <View style={s.mainBooksHeader}>
                      <Text style={s.mainBooksTitle}>주교재</Text>
                      {data.isAiDraft ? <AiDraftTag /> : null}
                    </View>
                    <View style={s.chips}>
                      {mainBooks.map((book) => (
                        <Chip
                          key={book.textbookId}
                          role="radio"
                          label={book.name}
                          selected={book.isSelected}
                          muted
                          disabled={pending || editing}
                          onPress={() => {
                            if (!book.isSelected) onSelectTextbook(book.textbookId);
                          }}
                        />
                      ))}
                    </View>
                  </View>
                  {bookRows.map(({ label, value }, index) => (
                    <Fragment key={`${index}-${label}-${value}`}>
                      <View style={s.divider} />
                      <Row label={label} value={value} />
                    </Fragment>
                  ))}
                </View>
              </Section>

              <Section
                title="주차별 계획"
                trailing={
                  <Pressable
                    role="button"
                    accessibilityLabel={editing ? '완료' : '고치기'}
                    disabled={pending}
                    onPress={editing ? onFinishEdit : onStartEdit}
                    hitSlop={10}
                    style={s.link}
                  >
                    <Text style={s.linkText}>{editing ? '완료' : '고치기'}</Text>
                  </Pressable>
                }
              >
                <View style={[s.card, editing && s.cardEditing]}>
                  {data.stages.map((stage, index) => (
                    <Fragment key={stage.sortOrder}>
                      {index > 0 ? <View style={s.divider} /> : null}
                      <View style={s.stage}>
                        <View style={s.weeks}>
                          <Text style={s.weeksText}>{stage.periodLabel}</Text>
                        </View>
                        <View style={s.stageCopy}>
                          <Text style={s.stageTitle}>{stage.name}</Text>
                          {edits ? (
                            <TextInput
                              small
                              multiline
                              rows={1}
                              accessibilityLabel={`${stage.name} 내용`}
                              value={edits[stage.sortOrder] ?? stage.content}
                              editable={!pending}
                              maxLength={200}
                              onChangeText={(value) => onChangeStage(stage.sortOrder, value)}
                            />
                          ) : (
                            <Text style={s.stageBody}>{stage.content}</Text>
                          )}
                        </View>
                      </View>
                    </Fragment>
                  ))}
                </View>
              </Section>

              <Section
                title="수업 타임라인"
                trailing={<Text style={s.sectionTrailing}>{`${data.minutesPerLesson}분`}</Text>}
              >
                <View style={[s.card, s.timelineCard]}>
                  <View style={s.bar}>
                    {data.lessonStructure.map((part, index) => (
                      <View
                        key={index}
                        style={[
                          s.barSegment,
                          {
                            flex: part.minutes,
                            backgroundColor: timelineColors[index % timelineColors.length],
                          },
                        ]}
                      />
                    ))}
                  </View>
                  <View style={s.legend}>
                    {data.lessonStructure.map((part, index) => (
                      <View key={index} style={s.legendRow}>
                        <View style={s.legendName}>
                          <View
                            style={[
                              s.swatch,
                              { backgroundColor: timelineColors[index % timelineColors.length] },
                            ]}
                          />
                          <Text style={s.rowLabel}>{part.part}</Text>
                        </View>
                        <Text style={s.rowValue}>{`${part.minutes}분`}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              </Section>

              {suggestion ? (
                <Section title="수업 일정 제안">
                  <View style={s.card}>
                    <Row
                      label="요일 · 시간"
                      value={`${suggestion.days.join(' · ')}  ${suggestion.startTime} ~ ${suggestion.endTime}`}
                    />
                    <View style={s.divider} />
                    <Row
                      label="정산"
                      value={`${suggestion.settlementLessons}회차마다 · ${suggestion.paymentTiming === 'PREPAID' ? '선불' : '후불'}`}
                    />
                  </View>
                </Section>
              ) : null}

              {data.memoReflections.length > 0 ? (
                <View style={s.memo}>
                  <Text style={s.memoLabel}>상담 메모 반영</Text>
                  <View style={s.memoBox}>
                    <Text style={s.memoText}>{data.memoReflections.join('\n')}</Text>
                  </View>
                </View>
              ) : null}
            </View>
          )}
        </ScrollView>

        {footer ? (
          <View style={s.cta}>
            <BottomDim />
            {footer}
          </View>
        ) : null}
      </View>
      {children}
    </SafeAreaView>
  );
}

function Section({
  title,
  trailing,
  children,
}: {
  title: string;
  trailing?: ReactNode;
  children: ReactNode;
}) {
  return (
    <View style={s.section}>
      <View style={s.sectionHeader}>
        <Text style={s.sectionTitle}>{title}</Text>
        {trailing}
      </View>
      {children}
    </View>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.row}>
      <Text style={s.rowLabel}>{label}</Text>
      <Text style={[s.rowValue, s.rowValueEnd]}>{value}</Text>
    </View>
  );
}

const body13 = { ...typography.body[5].medium, lineHeight: lineHeight[13] };
const body14 = { ...typography.body[4].semiBold, lineHeight: lineHeight[13] };

const s = StyleSheet.create({
  safe: { flex: 1, alignItems: 'center', backgroundColor: semantic.surface.input },
  phone: { flex: 1, width: '100%', maxWidth: 440 },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: padding[24],
    paddingVertical: padding[12],
  },
  icon: { width: 24, height: 24 },
  title: { ...typography.body[1].bold, textAlign: 'center', color: semantic.text.default.strong },
  scroll: { flex: 1 },
  content: { paddingVertical: padding[12], gap: gap[20] },
  summaryBlock: { gap: gap[20] },
  intro: { paddingHorizontal: padding[24] },
  band: { height: 12, backgroundColor: semantic.surface.default },
  tag: {
    alignSelf: 'flex-start',
    paddingHorizontal: unit[10],
    paddingVertical: padding[8],
    borderRadius: radius.full,
    backgroundColor: semantic.surface.brand,
  },
  tagText: {
    ...typography.caption[1].semiBold,
    lineHeight: lineHeight[12],
    color: semantic.text.brand.assistive,
  },
  headline: { gap: gap[4], paddingVertical: padding[12] },
  heading: {
    ...typography.heading[1].bold,
    lineHeight: lineHeight[18],
    color: semantic.text.default.neutral,
  },
  summary: { ...typography.body[5].regular, color: semantic.text.default.weak },
  notice: {
    paddingHorizontal: padding[12],
    paddingVertical: padding[8],
    borderRadius: radius.small,
    backgroundColor: semantic.surface.focused,
  },
  noticeText: {
    ...typography.caption[1].medium,
    lineHeight: lineHeight[12],
    color: semantic.text.brand.assistive,
  },
  sections: { paddingHorizontal: padding[24], paddingVertical: padding[12], gap: gap[20] },
  section: { gap: gap[8] },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: padding[8],
  },
  sectionTitle: { ...body14, color: semantic.text.default.neutral },
  sectionTrailing: { ...body14, color: semantic.text.brand.assistive },
  link: { height: 24, justifyContent: 'center', paddingHorizontal: padding[12] },
  linkText: { ...typography.body[3].semiBold, color: semantic.action.default },
  card: {
    gap: gap[20],
    paddingHorizontal: padding[16],
    paddingVertical: padding[20],
    borderRadius: radius.medium,
    backgroundColor: semantic.surface.subtle,
  },
  cardEditing: { gap: gap[16] },
  divider: { height: 0.5, borderRadius: radius.small, backgroundColor: semantic.border.default },
  mainBooks: { gap: gap[12] },
  mainBooksHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  mainBooksTitle: {
    ...typography.body[5].semiBold,
    lineHeight: lineHeight[13],
    color: semantic.text.default.neutral,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: padding[8] },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: gap[12],
  },
  rowLabel: { ...body14, color: semantic.text.default.neutral },
  rowValue: {
    ...typography.body[4].medium,
    lineHeight: lineHeight[13],
    color: semantic.text.default.weak,
  },
  rowValueEnd: { flexShrink: 1, textAlign: 'right' },
  stage: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: gap[8],
  },
  weeks: {
    padding: padding[4],
    borderRadius: radius.small,
    backgroundColor: semantic.surface.brand,
  },
  weeksText: {
    ...typography.caption[1].medium,
    lineHeight: lineHeight[12],
    color: semantic.text.brand.assistive,
  },
  // 시안 너비 220. 좁은 화면에서는 줄어듭니다.
  stageCopy: { width: 220, flexShrink: 1, minWidth: 0, gap: gap[4] },
  stageTitle: { ...body14, color: semantic.text.default.neutral },
  stageBody: { ...body13, color: semantic.text.default.weak },
  timelineCard: { gap: 29 },
  bar: { flexDirection: 'row', gap: 7 },
  barSegment: { height: 24, borderRadius: radius.small },
  legend: { gap: gap[12] },
  legendRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  legendName: { flexDirection: 'row', alignItems: 'center', gap: gap[16] },
  swatch: { width: 16, height: 16, borderRadius: radius.small },
  memo: { gap: gap[8] },
  memoLabel: {
    ...typography.body[5].semiBold,
    paddingHorizontal: padding[8],
    color: semantic.text.default.neutral,
  },
  memoBox: {
    paddingHorizontal: padding[12],
    paddingVertical: padding[16],
    borderRadius: radius.small,
    borderWidth: lineWeight.regular,
    borderColor: semantic.border.default,
    backgroundColor: semantic.surface.input,
  },
  memoText: {
    ...typography.body[4].medium,
    lineHeight: lineHeight[13],
    color: semantic.text.default.weak,
  },
  cta: {
    gap: gap[8],
    paddingHorizontal: padding[24],
    paddingVertical: padding[20],
    backgroundColor: semantic.surface.input,
  },
});

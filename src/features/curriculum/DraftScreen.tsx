import arrowBackImage from '../../../assets/images/arrow_back.svg';
import { Fragment, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActionButton } from '@/components/ActionButton';
import { TextInput } from '@/components/TextInput';
import { primitive, semantic } from '@/styles/colors';
import { gap, padding, radius, unit } from '@/styles/measurement';
import { lineHeight, typography } from '@/styles/typography';
import { totalMinutes } from './draft';
import type { CurriculumDraft } from './draft';

const { blue } = primitive;
/** 타임라인 막대·범례 색. 시안 순서대로 파랑 300·600·500·100 입니다. */
const timelineColors = [blue[300], blue[600], blue[500], blue[100]];

type Props = {
  draft: CurriculumDraft;
  /** false면 하단 버튼을 누를 수 없습니다. */
  canCreate?: boolean;
  onBack: () => void;
  onCreate: (memoReflect: string) => void;
};

/** T-27 커리큘럼 초안 */
export function DraftScreen({ draft, canCreate = true, onBack, onCreate }: Props) {
  const [memoReflect, setMemoReflect] = useState(draft.memoReflect);
  const minutes = totalMinutes(draft.timeline);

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
          <View style={s.intro}>
            <View style={s.tag}>
              <Text style={s.tagText}>{draft.tag}</Text>
            </View>
            <View style={s.headline}>
              <Text role="heading" style={s.heading}>
                {draft.title}
              </Text>
              <Text style={s.summary}>{draft.summary}</Text>
            </View>
          </View>

          <View style={s.notice}>
            <Text style={s.noticeText}>
              {
                '비슷한 학생 사례를 바탕으로 만든 초안이에요. 고친 내용은 과외\n만들기에 그대로 들어가요.'
              }
            </Text>
          </View>

          <View style={s.sections}>
            <Section title="결제 · 이용권">
              <View style={s.card}>
                {draft.stages.map((stage, index) => (
                  <Fragment key={stage.weeks}>
                    {index > 0 ? <View style={s.divider} /> : null}
                    <View style={s.stage}>
                      <View style={s.weeks}>
                        <Text style={s.weeksText}>{stage.weeks}</Text>
                      </View>
                      <View style={s.stageCopy}>
                        <Text style={s.stageTitle}>{stage.title}</Text>
                        <Text style={s.stageBody}>{stage.description}</Text>
                      </View>
                    </View>
                  </Fragment>
                ))}
              </View>
            </Section>

            <Section title="수업 타임라인" trailing={`${minutes}분`}>
              <View style={[s.card, s.timelineCard]}>
                <View style={s.bar}>
                  {draft.timeline.map((segment, index) => (
                    <View
                      key={segment.label}
                      style={[
                        s.barSegment,
                        { flex: segment.minutes, backgroundColor: timelineColors[index] },
                      ]}
                    />
                  ))}
                </View>
                <View style={s.legend}>
                  {draft.timeline.map((segment, index) => (
                    <View key={segment.label} style={s.legendRow}>
                      <View style={s.legendName}>
                        <View style={[s.swatch, { backgroundColor: timelineColors[index] }]} />
                        <Text style={s.legendLabel}>{segment.label}</Text>
                      </View>
                      <Text style={s.legendValue}>{`${segment.minutes}분`}</Text>
                    </View>
                  ))}
                </View>
              </View>
            </Section>

            <Section title="수업 일정 제안">
              <View style={s.card}>
                {draft.schedule.map((row, index) => (
                  <Fragment key={row.label}>
                    {index > 0 ? <View style={s.divider} /> : null}
                    <View style={s.scheduleRow}>
                      <Text style={s.scheduleLabel}>{row.label}</Text>
                      <Text style={s.scheduleValue}>{row.value}</Text>
                    </View>
                  </Fragment>
                ))}
              </View>
            </Section>

            <View style={s.memo}>
              <View style={s.memoLabel}>
                <Text style={s.memoLabelText}>상담 메모 반영</Text>
              </View>
              <TextInput
                accessibilityLabel="상담 메모 반영"
                value={memoReflect}
                onChangeText={setMemoReflect}
              />
            </View>
          </View>
        </ScrollView>

        <View style={s.cta}>
          <ActionButton
            label="이 커리큘럼으로 과외 만들기"
            disabled={!canCreate}
            onPress={() => onCreate(memoReflect.trim())}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

function Section({
  title,
  trailing,
  children,
}: {
  title: string;
  trailing?: string;
  children: React.ReactNode;
}) {
  return (
    <View style={s.section}>
      <View style={[s.sectionHeader, trailing ? s.sectionHeaderTight : null]}>
        <Text style={s.sectionTitle}>{title}</Text>
        {trailing ? <Text style={s.sectionTrailing}>{trailing}</Text> : null}
      </View>
      {children}
    </View>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, alignItems: 'center', backgroundColor: semantic.surface.input },
  phone: { flex: 1, width: '100%', maxWidth: 390 },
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
  content: { paddingVertical: padding[12], gap: gap[12] },
  intro: { paddingHorizontal: padding[24] },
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
    marginHorizontal: padding[24],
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
  sectionHeaderTight: { paddingHorizontal: padding[4] },
  sectionTitle: {
    ...typography.body[4].semiBold,
    lineHeight: lineHeight[13],
    color: semantic.text.default.neutral,
  },
  sectionTrailing: {
    ...typography.body[4].semiBold,
    lineHeight: lineHeight[13],
    paddingHorizontal: padding[4],
    color: semantic.text.brand.assistive,
  },
  card: {
    gap: gap[20],
    paddingHorizontal: padding[16],
    paddingVertical: padding[20],
    borderRadius: radius.medium,
    backgroundColor: semantic.surface.subtle,
  },
  divider: { height: 0.5, borderRadius: radius.small, backgroundColor: semantic.border.default },
  stage: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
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
  stageCopy: { width: 220, gap: gap[4] },
  stageTitle: {
    ...typography.body[4].semiBold,
    lineHeight: lineHeight[13],
    color: semantic.text.default.neutral,
  },
  stageBody: {
    ...typography.body[5].medium,
    lineHeight: lineHeight[13],
    color: semantic.text.default.weak,
  },
  timelineCard: { gap: 29 },
  bar: { flexDirection: 'row', gap: 7 },
  barSegment: { height: 24, borderRadius: radius.small },
  legend: { gap: gap[12] },
  legendRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  legendName: { flexDirection: 'row', alignItems: 'center', gap: gap[16] },
  swatch: { width: 16, height: 16, borderRadius: radius.small },
  legendLabel: {
    ...typography.body[4].semiBold,
    lineHeight: lineHeight[13],
    color: semantic.text.default.neutral,
  },
  legendValue: {
    ...typography.body[4].medium,
    lineHeight: lineHeight[13],
    color: semantic.text.default.weak,
  },
  scheduleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  scheduleLabel: {
    ...typography.body[4].semiBold,
    lineHeight: lineHeight[13],
    color: semantic.text.default.neutral,
  },
  scheduleValue: {
    ...typography.body[4].medium,
    lineHeight: lineHeight[13],
    color: semantic.text.default.weak,
  },
  memo: { gap: gap[8] },
  memoLabel: { paddingHorizontal: padding[8] },
  memoLabelText: {
    ...typography.body[5].semiBold,
    color: semantic.text.default.neutral,
  },
  cta: {
    paddingHorizontal: padding[24],
    paddingVertical: padding[20],
    backgroundColor: semantic.surface.input,
  },
});

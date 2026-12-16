import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import closeIcon from '../../../assets/images/close_21.svg';
import sentIcon from '../../../assets/images/sent_16.svg';
import { primitive, semantic } from '@/styles/colors';
import { gap, padding, radius } from '@/styles/measurement';
import type { FirstLesson } from './firstLesson';

type Props = {
  firstLesson: FirstLesson | null;
  onHide: () => void;
  hiding?: boolean;
  errorMessage?: string;
};

/** 첫 과외 준비 네 단계를 마친 뒤의 안내와 첫 수업 (T-29) */
export function PreparationComplete({ firstLesson, onHide, hiding, errorMessage }: Props) {
  return (
    <View style={s.contents}>
      <View style={s.notice}>
        <View style={s.noticeCopy}>
          <Text role="heading" style={s.noticeTitle}>
            첫 과외 준비를 모두 마쳤어요
          </Text>
          <Text style={s.noticeText}>
            소개서는 설정에서, 커리큘럼은 학생 상세에서 다시 볼 수 있어요
          </Text>
        </View>
        <Pressable
          role="button"
          accessibilityLabel="첫 과외 준비 완료 안내 닫기"
          disabled={hiding}
          onPress={onHide}
          hitSlop={8}
        >
          <Image source={closeIcon} style={s.close} accessible={false} />
        </Pressable>
      </View>
      {errorMessage && (
        <Text role="alert" style={s.noticeText}>
          {errorMessage}
        </Text>
      )}
      {firstLesson && (
        <View style={s.section}>
          <Text role="heading" style={s.sectionTitle}>
            첫 수업
          </Text>
          <View style={s.card}>
            <View style={s.info}>
              <View style={s.studentRow}>
                <Text style={s.student}>{firstLesson.studentName}</Text>
                <Text style={s.description}>{firstLesson.description}</Text>
              </View>
              <View style={s.lines}>
                <Text style={s.line}>{firstLesson.dateLabel}</Text>
                <Text style={s.line}>{firstLesson.cycleLabel}</Text>
              </View>
            </View>
            {firstLesson.invited && (
              <View style={s.tag}>
                <Image source={sentIcon} style={s.tagIcon} accessible={false} />
                <Text style={s.tagText}>초대함</Text>
              </View>
            )}
          </View>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  contents: { paddingHorizontal: padding[24], paddingTop: padding[12], gap: gap[20] },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: padding[8],
    paddingVertical: padding[16],
    borderRadius: radius.medium,
    backgroundColor: semantic.surface.subtle,
  },
  noticeCopy: { flex: 1, gap: gap[4] },
  noticeTitle: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
    color: semantic.text.brand.assistive,
  },
  noticeText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
    color: semantic.text.default.weak,
  },
  close: { width: 21.333, height: 21.333 },
  section: { gap: gap[8] },
  sectionTitle: {
    paddingHorizontal: padding[4],
    fontSize: 16,
    lineHeight: 22,
    letterSpacing: -0.2,
    fontWeight: '600',
    color: semantic.text.default.neutral,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: gap[8],
    padding: padding[16],
    borderRadius: radius.medium,
    backgroundColor: semantic.surface.subtle,
  },
  info: { flex: 1, gap: gap[12] },
  studentRow: { flexDirection: 'row', alignItems: 'flex-end', gap: gap[4] },
  student: {
    fontSize: 16,
    lineHeight: 22,
    letterSpacing: -0.2,
    fontWeight: '700',
    color: semantic.text.default.neutral,
  },
  description: {
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '500',
    color: semantic.text.default.neutral,
  },
  lines: { gap: gap[2] },
  line: { fontSize: 13, lineHeight: 18, fontWeight: '600', color: semantic.text.default.weak },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: gap[4],
    padding: padding[4],
    borderRadius: radius.small,
    backgroundColor: primitive.green[100],
  },
  tagIcon: { width: 16, height: 16 },
  tagText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
    color: semantic.text.feedback.success,
  },
});

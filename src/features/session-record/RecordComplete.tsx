import { Image } from 'expo-image';
import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActionButton } from '@/components/ActionButton';
import { semantic as c } from '@/styles/colors';
import { typography as t } from '@/styles/typography';
import { s } from './styles';
import success from '../../../assets/images/record-success.svg';
import type { LessonContext, RecordShareTarget, SessionRecord, SessionRecordResult } from './types';
type Props = {
  lesson: LessonContext;
  sharingAvailable?: boolean;
  sharingUnavailableMessage?: string;
  onRetrySharing?: () => void;
  parentUpdateEnabled?: boolean;
  homeworkShareEnabled?: boolean;
  homeworkToParent?: boolean;
  record: SessionRecord;
  result: SessionRecordResult;
  onShare: (target: RecordShareTarget) => void | Promise<void>;
  onReport: () => void;
  onHome: () => void;
};
export function RecordComplete({
  lesson,
  record,
  result,
  onShare,
  onReport,
  onHome,
  sharingAvailable = true,
  sharingUnavailableMessage,
  onRetrySharing,
  parentUpdateEnabled = true,
  homeworkShareEnabled = true,
  homeworkToParent = false,
}: Props) {
  const hasHomework = Boolean(record.nextHomework.trim());
  const [sent, setSent] = useState<Partial<Record<RecordShareTarget, boolean>>>({});
  const [shareError, setShareError] = useState<string | null>(null);
  const [sending, setSending] = useState<RecordShareTarget | null>(null);
  const locked = useRef(false);
  async function share(target: RecordShareTarget) {
    if (locked.current || sent[target]) return;
    locked.current = true;
    setSending(target);
    setShareError(null);
    try {
      await onShare(target);
      setSent((value) => ({ ...value, [target]: true }));
    } catch (error) {
      setShareError(
        error instanceof Error ? error.message : '공유를 준비하지 못했어요. 다시 시도해 주세요.',
      );
    } finally {
      locked.current = false;
      setSending(null);
    }
  }
  return (
    <SafeAreaView style={s.safe}>
      <View style={s.phone}>
        <ScrollView contentContainerStyle={v.content}>
          <View style={v.hero}>
            <Image source={success} style={v.success} accessibilityLabel="기록 완료" />
            <Text role="heading" style={v.title}>
              {result.sessionNumber ?? lesson.sessionNumber}회차 기록 완료
            </Text>
          </View>
          {(parentUpdateEnabled || homeworkShareEnabled) && (
            <Text style={v.sectionLabel}>카톡으로 보내기</Text>
          )}
          {parentUpdateEnabled && (
            <View style={v.shareCard}>
              <View style={v.shareDescription}>
                <Text style={v.cardTitle}>{lesson.studentName} 학생 오늘 근황</Text>
                <Text style={v.recipient}>
                  {sharingAvailable
                    ? `${lesson.studentName} 학부모님`
                    : '카카오 공유를 준비 중이에요'}
                </Text>
              </View>
              <ActionButton
                label={sent['parent-summary'] ? '전송 완료' : '카톡 보내기'}
                size="M"
                accessibilityHint="학부모용 오늘 근황 카드 공유"
                loading={sending === 'parent-summary'}
                disabled={!sharingAvailable || Boolean(sending) || sent['parent-summary']}
                onPress={() => void share('parent-summary')}
              />
            </View>
          )}
          {homeworkShareEnabled && (
            <View style={v.shareCard}>
              <View style={v.shareDescription}>
                <Text style={v.cardTitle}>다음 숙제</Text>
                <Text style={v.recipient}>
                  {hasHomework
                    ? `${lesson.studentName} ${homeworkToParent ? '학부모님' : '학생'}`
                    : '등록된 다음 숙제가 없어요'}
                </Text>
              </View>
              <ActionButton
                label={sent['student-homework'] ? '전송 완료' : '카톡 보내기'}
                size="M"
                loading={sending === 'student-homework'}
                disabled={
                  !hasHomework || !sharingAvailable || Boolean(sending) || sent['student-homework']
                }
                accessibilityHint={
                  homeworkToParent ? '학부모용 다음 숙제 카드 공유' : '학생용 다음 숙제 카드 공유'
                }
                onPress={() => void share('student-homework')}
              />
            </View>
          )}
          <View style={v.info}>
            <Text style={v.infoText}>
              {sharingAvailable
                ? parentUpdateEnabled || homeworkShareEnabled
                  ? '카카오톡에서 실제로 보낸 뒤 ‘보냈어요’를 눌러 발송을 확인해 주세요.'
                  : '현재 설정에 따라 근황·숙제 카톡을 보내지 않아요.'
                : (sharingUnavailableMessage ?? '기록은 저장했어요. 공유 설정을 확인해 주세요.')}
            </Text>
          </View>
          {shareError && (
            <Text role="alert" style={s.warning}>
              {shareError}
            </Text>
          )}
          {!sharingAvailable && onRetrySharing && (
            <ActionButton
              label="공유 설정 다시 확인"
              variant="text"
              size="M"
              fullWidth
              onPress={onRetrySharing}
            />
          )}
          <Text style={v.detailsLabel}>완료 내역</Text>
          <View style={v.details}>
            <View style={v.detailRow}>
              <Text style={v.tick}>✓</Text>
              <Text style={v.detailText}>
                {sharingAvailable && parentUpdateEnabled
                  ? '학부모님께 오늘 근황을 공유할 수 있어요'
                  : '수업 기록을 저장했어요'}
              </Text>
            </View>
            <View style={v.detailRow}>
              <Text style={v.tick}>✓</Text>
              <Text style={v.detailText}>
                {hasHomework
                  ? sharingAvailable && homeworkShareEnabled
                    ? `${homeworkToParent ? '학부모님' : '학생'}에게 숙제 알림을 공유할 수 있어요\n· ${record.nextHomework}`
                    : `다음 숙제를 기록했어요\n· ${record.nextHomework}`
                  : '다음 숙제는 등록하지 않았어요'}
              </Text>
            </View>
            {result.reportReady ? (
              <View style={[v.detailRow, v.lastRow]}>
                <Text style={v.tick}>✓</Text>
                <Text style={v.detailText}>
                  정산 {result.totalCount}회차가 채워져 정산 리포트와 교육비 안내를 만들었어요
                </Text>
              </View>
            ) : (
              <View style={[v.detailRow, v.lastRow]}>
                <Text style={v.tick}>✓</Text>
                <Text style={v.detailText}>
                  인정 회차 {result.completedCount}/{result.totalCount}를 기록했어요
                </Text>
              </View>
            )}
          </View>
          <View style={v.spacer} />
          <View style={v.actions}>
            <ActionButton
              label="정산 리포트 확인하기"
              disabled={!result.reportReady}
              onPress={onReport}
            />
            <ActionButton label="홈으로" variant="secondary" onPress={onHome} />
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}
const v = StyleSheet.create({
  content: { paddingHorizontal: 24, paddingBottom: 52, flexGrow: 1 },
  hero: { alignItems: 'center', paddingTop: 36, marginBottom: 28 },
  success: { width: 114, height: 114, marginBottom: 8 },
  title: { ...t.body[1].semiBold, color: c.text.brand.assistive },
  sectionLabel: {
    ...t.body[5].semiBold,
    color: c.text.default.normal,
    marginLeft: 8,
    marginBottom: 12,
  },
  shareCard: {
    minHeight: 82,
    backgroundColor: c.surface.subtle,
    borderRadius: 8,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 4,
  },
  shareDescription: { flex: 1, gap: 4 },
  cardTitle: { ...t.body[3].bold, color: c.text.default.normal },
  recipient: { ...t.body[5].regular, color: c.text.default.normal },
  info: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    backgroundColor: c.surface.focused,
    borderRadius: 4,
    marginTop: 8,
    marginBottom: 20,
  },
  infoText: { ...t.caption[1].regular, color: c.text.brand.assistive, flex: 1 },
  detailsLabel: {
    ...t.body[5].medium,
    color: c.text.default.normal,
    marginLeft: 8,
    marginBottom: 12,
  },
  details: { backgroundColor: c.surface.subtle, paddingHorizontal: 12, borderRadius: 8 },
  detailRow: {
    minHeight: 56,
    paddingHorizontal: 4,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    borderBottomWidth: 1,
    borderColor: c.border.default,
  },
  lastRow: { borderBottomWidth: 0 },
  tick: { fontSize: 18, color: c.action.default },
  detailText: { ...t.body[4].semiBold, color: c.text.brand.assistive, flex: 1 },
  spacer: { flexGrow: 1, minHeight: 40 },
  actions: { gap: 8 },
});

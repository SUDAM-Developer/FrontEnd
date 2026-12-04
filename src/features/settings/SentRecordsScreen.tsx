import { useState } from 'react';
import { Image } from 'expo-image';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActionButton } from '@/components/ActionButton';
import { AppGraphic } from '@/components/AppGraphic';
import type { Resource } from '@/hooks/useApiResource';
import { semantic } from '@/styles/colors';
import { gap, grid, lineWeight, padding, radius } from '@/styles/measurement';
import { fontWeight, typography } from '@/styles/typography';
import arrowBackImage from '../../../assets/images/arrow_back.svg';
import sentImage from '../../../assets/images/sent_16.svg';
import { channelLabel, formatRecordTime, recordsOf, sentRecordTabs } from './sentRecords';
import type { SentRecord, SentRecordStatus } from './sentRecords';

type SentRecordsScreenProps = {
  records: Resource<SentRecord[]>;
  initialStatus?: SentRecordStatus;
  /** 정산 리포트 기록만 조회한 경우 true. 다른 공유까지 없는 것처럼 보이지 않게 안내합니다. */
  reportsOnly?: boolean;
  onBack: () => void;
  onRetry: () => void;
};

/** T-21 발송 기록 */
export function SentRecordsScreen({
  records,
  initialStatus = 'sent',
  reportsOnly = false,
  onBack,
  onRetry,
}: SentRecordsScreenProps) {
  const [status, setStatus] = useState(initialStatus);
  return (
    <SafeAreaView style={s.page}>
      <View style={s.phone}>
        <View style={s.header}>
          <Pressable
            role="button"
            accessibilityLabel="뒤로 가기"
            hitSlop={10}
            onPress={onBack}
            style={s.headerSide}
          >
            <Image source={arrowBackImage} style={s.headerSide} accessible={false} />
          </Pressable>
          <Text role="heading" style={s.headerTitle}>
            발송 기록
          </Text>
          <View style={s.headerSide} />
        </View>
        <ScrollView style={s.scroll} contentContainerStyle={s.content}>
          <View style={s.notice}>
            <Text style={s.noticeText}>
              카카오톡 공유로 보낸 기록이에요. 학부모님이 링크를 열었는지는 리포트 화면에서 볼 수
              있어요.
              {reportsOnly && ' 지금은 정산 리포트 기록만 보여요.'}
            </Text>
          </View>
          <View role="tablist" accessibilityLabel="발송 상태" style={s.tabs}>
            {sentRecordTabs.map((tab) => {
              const selected = tab.status === status;
              return (
                <Pressable
                  key={tab.status}
                  role="tab"
                  aria-selected={selected}
                  onPress={() => setStatus(tab.status)}
                  style={[s.tab, selected && s.tabSelected]}
                >
                  <Text style={[s.tabText, selected && s.tabTextSelected]}>{tab.label}</Text>
                </Pressable>
              );
            })}
          </View>
          <RecordList
            records={records}
            status={status}
            reportsOnly={reportsOnly}
            onRetry={onRetry}
          />
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

function RecordList({
  records,
  status,
  reportsOnly,
  onRetry,
}: {
  records: Resource<SentRecord[]>;
  status: SentRecordStatus;
  reportsOnly: boolean;
  onRetry: () => void;
}) {
  if (records.status === 'loading')
    return (
      <View role="progressbar" accessibilityLabel="발송 기록 불러오는 중" aria-busy style={s.list}>
        <View style={s.skeleton} />
        <View style={s.skeleton} />
        <View style={s.skeleton} />
      </View>
    );
  if (records.status === 'error')
    return (
      <View style={s.error}>
        <Text role="alert" style={s.errorText}>
          {records.message}
        </Text>
        <ActionButton label="다시 시도" onPress={onRetry} />
      </View>
    );
  const items = recordsOf(records.data, status);
  if (items.length === 0)
    return (
      <View style={s.empty}>
        <Text style={s.emptyText}>
          {sentRecordTabs.find((tab) => tab.status === status)?.empty}{' '}
          {reportsOnly ? '리포트가' : '카톡이'} 없어요
        </Text>
        <AppGraphic name="nothingFound" />
      </View>
    );
  return (
    <View role="list" style={s.list}>
      {items.map((record) => (
        <View key={record.id} role="listitem" style={s.card}>
          <View style={s.cardHeader}>
            <View style={s.cardTitle}>
              <Text style={s.kind}>{record.title}</Text>
              <Text style={s.recipient}>{record.recipient}</Text>
            </View>
            <StatusTag status={record.status} />
          </View>
          <View style={s.cardFooter}>
            <Text style={s.meta}>{record.channel && channelLabel[record.channel]}</Text>
            <Text style={s.meta}>{record.at && formatRecordTime(record.at)}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

function StatusTag({ status }: { status: SentRecordStatus }) {
  return (
    <View style={[s.tag, tagBox[status]]}>
      {status === 'sent' && <Image source={sentImage} style={s.tagIcon} accessible={false} />}
      <Text style={[s.tagText, tagText[status]]}>
        {sentRecordTabs.find((tab) => tab.status === status)?.label}
      </Text>
    </View>
  );
}

const caption = { ...typography.caption[1].medium, lineHeight: 16 };

const s = StyleSheet.create({
  page: { flex: 1, alignItems: 'center', backgroundColor: semantic.surface.input },
  phone: { flex: 1, width: '100%', maxWidth: 390 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: grid.margin,
    paddingVertical: padding[12],
  },
  headerSide: { width: 24, height: 24 },
  headerTitle: { ...typography.body[1].bold, color: semantic.text.default.strong },
  scroll: { flex: 1 },
  content: {
    paddingHorizontal: grid.margin,
    paddingTop: padding[12],
    paddingBottom: padding[24],
    gap: gap[20],
  },
  notice: {
    paddingHorizontal: padding[12],
    paddingVertical: padding[8],
    borderRadius: radius.small,
    backgroundColor: semantic.surface.focused,
  },
  noticeText: { ...caption, color: semantic.text.brand.assistive },
  tabs: {
    flexDirection: 'row',
    height: 44,
    borderBottomWidth: lineWeight.regular,
    borderColor: semantic.border.default,
  },
  // 시안의 탭은 폭을 다섯 칸으로 나눈 크기(342 중 68.4)입니다.
  tab: {
    width: '20%',
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: lineWeight.bold,
    borderColor: 'transparent',
  },
  tabSelected: { borderColor: semantic.border.focused },
  tabText: { ...typography.body[5].medium, color: semantic.text.default.weak },
  tabTextSelected: { fontWeight: fontWeight.semiBold, color: semantic.text.brand.assistive },
  list: { gap: gap[12] },
  card: {
    paddingHorizontal: padding[12],
    paddingVertical: padding[20],
    gap: gap[16],
    borderRadius: radius.medium,
    backgroundColor: semantic.surface.subtle,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: gap[8],
  },
  cardTitle: { flex: 1, gap: gap[4] },
  kind: { ...typography.body[5].semiBold, color: semantic.text.default.strong },
  recipient: { ...typography.body[3].semiBold, color: semantic.text.default.neutral },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: gap[8],
    // 구분선 1을 더해 시안의 간격 8이 됩니다.
    paddingTop: padding[8] - lineWeight.regular,
    borderTopWidth: lineWeight.regular,
    borderColor: semantic.border.default,
  },
  meta: { ...caption, color: semantic.text.default.weak },
  tag: {
    height: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: gap[4],
    paddingHorizontal: padding[4],
    borderRadius: radius.small,
  },
  tagIcon: { width: 16, height: 16 },
  tagText: caption,
  skeleton: {
    height: 122,
    borderRadius: radius.medium,
    backgroundColor: semantic.surface.disabled,
  },
  empty: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: padding[16],
    paddingVertical: padding[20],
    borderRadius: radius.medium,
    backgroundColor: semantic.surface.subtle,
  },
  emptyText: {
    ...typography.body[3].semiBold,
    flex: 1,
    color: semantic.text.default.neutral,
  },
  error: {
    gap: gap[16],
    padding: padding[20],
    borderRadius: radius.medium,
    backgroundColor: semantic.surface.subtle,
  },
  errorText: { ...typography.body[4].medium, color: semantic.text.default.weak },
});

const tagBox = StyleSheet.create({
  sent: { backgroundColor: semantic.surface.success },
  viewed: { minWidth: 54, backgroundColor: semantic.border.default },
  scheduled: { minWidth: 54, backgroundColor: semantic.surface.focused },
  unsent: { backgroundColor: semantic.surface.warning },
});

const tagText = StyleSheet.create({
  sent: { color: semantic.text.feedback.success },
  viewed: { color: semantic.text.default.weak },
  scheduled: { color: semantic.text.brand.assistive },
  unsent: { color: semantic.text.feedback.warning },
});

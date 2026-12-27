import { Image } from 'expo-image';
import { BottomDim } from '@/components/BottomDim';
import { padding } from '@/styles/measurement';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActionButton } from '@/components/ActionButton';
import { AppGraphic } from '@/components/AppGraphic';
import type { AppGraphicName } from '@/components/AppGraphic';
import type { DepositApprovalState, DepositStatusData } from './types';
import { s } from './styles';
import arrowBackImage from '../../../assets/images/arrow_back.svg';
const content: Record<
  DepositApprovalState,
  { graphic: AppGraphicName; title: string; subtitle: string; status: string }
> = {
  pending: {
    graphic: 'waiting',
    title: '입금 확인을 요청했어요',
    subtitle: '수담이 통장을 확인하면 알림을 보내 드려요.',
    status: '승인대기',
  },
  approved: {
    graphic: 'check',
    title: '입금이 확인됐어요',
    subtitle: '소개서 전문과 커리큘럼 이용권을 쓸 수 있어요.',
    status: '승인됨',
  },
  rejected: {
    graphic: 'nothingFound',
    title: '입금을 확인하지 못했어요',
    subtitle: '입금자명과 금액을 확인해 주세요.',
    status: '확인 못함',
  },
};
export function DepositStatusScreen({
  data,
  onBack,
  onHome,
  onOpenIntroduction,
  onRequestAgain,
  subtitle,
  showIntroduction = true,
}: {
  data: DepositStatusData;
  onBack: () => void;
  onHome: () => void;
  onOpenIntroduction: () => void;
  onRequestAgain: () => void;
  subtitle?: string;
  showIntroduction?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const item = content[data.state];
  const approved = data.state === 'approved';
  const rejected = data.state === 'rejected';
  return (
    <SafeAreaView edges={['top']} style={s.safe}>
      <View style={s.header}>
        <Pressable role="button" accessibilityLabel="뒤로 가기" onPress={onBack} hitSlop={10}>
          <Image source={arrowBackImage} style={s.backIcon} accessible={false} />
        </Pressable>
        <Text role="heading" style={s.headerTitle}>
          입금 확인
        </Text>
        <View style={s.spacer} />
      </View>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={s.content}>
        <View style={s.hero}>
          <AppGraphic name={item.graphic} size={114} />
          <View style={s.heroCopy}>
            <Text role="heading" style={[s.title, approved && s.approvedTitle]}>
              {item.title}
            </Text>
            <Text style={s.subtitle}>{subtitle ?? item.subtitle}</Text>
          </View>
        </View>
        <View style={s.details}>
          <View style={s.card}>
            <View style={s.amountRow}>
              <Text style={s.amountLabel}>금액</Text>
              <Text style={s.amount}>{data.amount.toLocaleString('ko-KR')}원</Text>
            </View>
            <View style={[s.line, s.amountLine]} />
            <View style={s.row}>
              <Text style={s.label}>상품</Text>
              <Text style={s.value}>{data.productName}</Text>
            </View>
            <View style={s.line} />
            <View style={s.row}>
              <Text style={s.label}>입금자명</Text>
              <Text style={s.value}>{data.payerName}</Text>
            </View>
            <View style={s.line} />
            <View style={s.row}>
              <Text style={s.label}>요청</Text>
              <Text style={s.value}>{data.requestedAtLabel || '-'}</Text>
            </View>
            <View style={s.line} />
            <View style={s.row}>
              <Text style={s.label}>상태</Text>
              <Text style={[s.value, s.status, approved && s.approved, rejected && s.rejected]}>
                {item.status}
                {approved && data.approvedAtLabel ? ` · ${data.approvedAtLabel}` : ''}
              </Text>
            </View>
          </View>
          {!approved && (
            <View style={s.notice}>
              <Text style={s.noticeText}>
                입금자명이 다르거나 금액이 맞지 않으면 확인이 늦어질 수 있어요. 확인이 안 되면
                카톡으로 연락드려요.
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
      <View style={[s.footer, { paddingBottom: Math.max(padding[20], insets.bottom) }]}>
        <BottomDim />
        {approved ? (
          <>
            {showIntroduction && (
              <ActionButton label="소개서 전문 보기" fullWidth onPress={onOpenIntroduction} />
            )}
            <ActionButton label="홈으로" fullWidth variant="secondary" onPress={onHome} />
          </>
        ) : rejected ? (
          <>
            <ActionButton label="다시 요청하기" fullWidth onPress={onRequestAgain} />
            <ActionButton label="홈으로" fullWidth variant="secondary" onPress={onHome} />
          </>
        ) : (
          <ActionButton label="홈으로" fullWidth onPress={onHome} />
        )}
      </View>
    </SafeAreaView>
  );
}

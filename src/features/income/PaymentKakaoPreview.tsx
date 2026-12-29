import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import { ThumbnailCard } from '@/components/ThumbnailCard';
import { semantic } from '@/styles/colors';
import { gap, padding, radius } from '@/styles/measurement';
import { typography } from '@/styles/typography';
import { paymentCardDetails } from '@/features/sharing/message';
import appIcon from '../../../assets/images/thumbnail-cards/kakao-profile.png';
import { remainingAmount } from './types';
import type { IncomeInvoice } from './types';

/** 12/24 추천 시안 C: 실제 입금 안내 데이터와 전용 썸네일을 사용한 미리보기입니다. */
export function PaymentKakaoPreview({
  invoice,
  buttonLabel = '교육비 보기',
}: {
  invoice: IncomeInvoice;
  buttonLabel?: string | null;
}) {
  const card = paymentCardDetails({
    studentName: invoice.studentName,
    billedAmount: invoice.billedAmount,
    remainingAmount: remainingAmount(invoice),
  });
  return (
    <View style={s.preview} testID="payment-kakao-preview">
      <View style={s.card}>
        <View style={s.header}>
          <Text style={s.headerText}>{card.header}</Text>
        </View>
        <ThumbnailCard type="deposit" />
        <View style={s.body}>
          <Text style={s.message}>
            {card.title}
            {'\n'}
            {card.description}
          </Text>
          <View style={s.summary}>
            {card.items.map(({ item, itemOp }) => (
              <View style={s.summaryRow} key={item}>
                <Text style={s.summaryLabel}>{item}</Text>
                <Text style={s.summaryAmount}>{itemOp}</Text>
              </View>
            ))}
          </View>
          {Boolean(buttonLabel) && (
            <View style={s.link}>
              <Text style={s.linkLabel}>{buttonLabel}</Text>
            </View>
          )}
        </View>
        <View style={s.footer}>
          <Image source={appIcon} style={s.appIcon} accessible={false} contentFit="contain" />
          <Text style={s.summaryLabel}>수담</Text>
        </View>
      </View>
    </View>
  );
}

// Figma 3011:31195 — 342 × 352 채팅 배경과 224px 메시지 카드. 긴 데이터는 자르지 않고 확장합니다.
const s = StyleSheet.create({
  preview: {
    minHeight: 352,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#BACEE0',
    borderRadius: radius.medium,
    paddingVertical: padding[16],
    paddingHorizontal: padding[8],
  },
  card: {
    width: '100%',
    maxWidth: 224,
    borderRadius: radius.medium,
    backgroundColor: semantic.surface.input,
    overflow: 'hidden',
  },
  header: {
    minHeight: 38,
    justifyContent: 'center',
    backgroundColor: '#FFE400',
    paddingHorizontal: padding[12],
    paddingVertical: padding[8],
  },
  headerText: { ...typography.body[4].semiBold, color: semantic.text.default.normal },
  body: {
    gap: gap[8],
    paddingHorizontal: padding[12],
    paddingVertical: padding[8],
  },
  message: { ...typography.caption[1].medium, color: semantic.text.default.normal },
  summary: {
    backgroundColor: semantic.surface.subtle,
    borderRadius: radius.small,
    padding: padding[8],
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: gap[4],
  },
  summaryLabel: { ...typography.caption[1].medium, color: semantic.text.default.weak },
  summaryAmount: {
    ...typography.body[5].semiBold,
    color: semantic.text.default.strong,
    textAlign: 'right',
    flexShrink: 1,
  },
  link: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: padding[12],
    borderRadius: radius.small,
    backgroundColor: semantic.surface.default,
  },
  linkLabel: { ...typography.caption[1].semiBold, color: semantic.text.default.neutral },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: gap[4],
    height: 32,
    borderTopWidth: 1,
    borderColor: semantic.border.subtle,
    paddingHorizontal: padding[12],
  },
  appIcon: { width: 16.874, height: 16.874 },
});

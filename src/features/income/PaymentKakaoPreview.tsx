import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import { ThumbnailCard } from '@/components/ThumbnailCard';
import { primitive, semantic } from '@/styles/colors';
import { typography } from '@/styles/typography';
import { paymentCardDetails } from '@/features/sharing/message';
import appIcon from '../../../assets/images/thumbnail-cards/kakao-profile.png';
import { remainingAmount } from './types';
import type { IncomeInvoice } from './types';

/** T-15 수입 · 일부 입금 SVG: 342×248 채팅 배경, 204px 피드 A형 카드. */
export function PaymentKakaoPreview({
  invoice,
  buttonLabel = '교육비 보기',
}: {
  invoice: IncomeInvoice;
  buttonLabel?: string | null;
}) {
  const { title, description } = paymentCardDetails({
    studentName: invoice.studentName,
    billedAmount: invoice.billedAmount,
    remainingAmount: remainingAmount(invoice),
  });
  return (
    <View style={s.chat} testID="payment-kakao-preview">
      <View style={s.card}>
        <ThumbnailCard type="deposit" />
        <View style={s.body}>
          <Text style={s.title}>{title}</Text>
          <Text style={s.description}>{description}</Text>
          {!!buttonLabel && (
            <View style={s.button}>
              <Text style={s.buttonText}>{buttonLabel.slice(0, 8)}</Text>
            </View>
          )}
        </View>
        <View style={s.footer}>
          <Image source={appIcon} style={s.appIcon} accessible={false} contentFit="contain" />
          <Text style={s.appName}>수담</Text>
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  chat: {
    minHeight: 248,
    alignItems: 'center',
    backgroundColor: '#C0D8EE',
    borderColor: semantic.border.default,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingBottom: 15,
    overflow: 'hidden',
  },
  card: {
    width: '100%',
    maxWidth: 204,
    marginTop: -6,
    backgroundColor: primitive.white[0],
    borderRadius: 8,
    overflow: 'hidden',
  },
  body: { paddingHorizontal: 11, paddingTop: 8, paddingBottom: 8, gap: 3 },
  title: {
    ...typography.caption[1].semiBold,
    fontSize: 11,
    lineHeight: 14,
    color: primitive.gray[650],
  },
  description: {
    ...typography.caption[1].regular,
    fontSize: 11,
    lineHeight: 14,
    color: primitive.gray[350],
  },
  button: {
    minHeight: 37,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: semantic.surface.default,
    borderRadius: 4,
    marginTop: 4,
  },
  buttonText: {
    ...typography.caption[1].semiBold,
    fontSize: 11,
    lineHeight: 14,
    color: primitive.gray[600],
  },
  footer: {
    minHeight: 30,
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderColor: semantic.border.subtle,
    paddingHorizontal: 11,
    gap: 4,
  },
  appIcon: { width: 15.4, height: 15.4 },
  appName: {
    ...typography.caption[1].regular,
    fontSize: 11,
    lineHeight: 14,
    color: primitive.gray[350],
  },
});

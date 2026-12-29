import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import { ThumbnailCard } from '@/components/ThumbnailCard';
import { semantic } from '@/styles/colors';
import appIcon from '../../../assets/images/thumbnail-cards/kakao-profile.png';
import { remainingAmount, won } from './types';
import type { IncomeInvoice } from './types';

/** 12/24 시안의 카카오 채팅 카드 미리보기입니다. 실제 청구 및 미입금 금액을 사용합니다. */
export function PaymentKakaoPreview({
  invoice,
  buttonLabel = '교육비 보기',
}: {
  invoice: IncomeInvoice;
  buttonLabel?: string | null;
}) {
  return (
    <View style={s.preview} testID="payment-kakao-preview">
      <View style={s.card}>
        <ThumbnailCard type="deposit" />
        <View style={s.body}>
          <View style={s.message}>
            <Text style={s.title}>{invoice.studentName} 학생 교육비 안내</Text>
            <Text style={s.description}>
              교육비 {won(invoice.billedAmount)}
              {'\n'}미입금액 {won(remainingAmount(invoice))}
            </Text>
          </View>
          {Boolean(buttonLabel) && (
            <View style={s.link}>
              <Text style={s.linkLabel}>{buttonLabel}</Text>
            </View>
          )}
        </View>
        <View style={s.footer}>
          <Image source={appIcon} style={s.appIcon} accessible={false} contentFit="contain" />
          <Text style={s.description}>수담</Text>
        </View>
      </View>
    </View>
  );
}

// Figma 3012:31414 — 342 × 248 채팅 배경과 204px 메시지 카드.
const s = StyleSheet.create({
  preview: {
    minHeight: 248,
    alignItems: 'center',
    backgroundColor: '#C0D8EE',
    borderWidth: 1,
    borderColor: semantic.border.default,
    borderRadius: 8,
    paddingBottom: 16,
    overflow: 'hidden',
  },
  card: {
    width: '100%',
    maxWidth: 204,
    marginTop: -6,
    borderRadius: 8,
    backgroundColor: semantic.surface.input,
    overflow: 'hidden',
  },
  body: {
    gap: 7.3,
    paddingHorizontal: 10.9,
    paddingVertical: 7.3,
  },
  message: { gap: 1.8 },
  title: {
    fontSize: 10.9,
    lineHeight: 14.6,
    fontWeight: '600',
    color: semantic.text.default.normal,
  },
  description: {
    fontSize: 10.9,
    lineHeight: 14.6,
    fontWeight: '500',
    color: semantic.text.default.weak,
  },
  link: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10.9,
    borderRadius: 3.6,
    backgroundColor: semantic.surface.default,
  },
  linkLabel: {
    fontSize: 10.9,
    lineHeight: 14.6,
    fontWeight: '600',
    color: semantic.text.default.neutral,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3.6,
    minHeight: 29.1,
    borderTopWidth: 1,
    borderColor: semantic.border.subtle,
    paddingHorizontal: 10.9,
    paddingVertical: 7.3,
  },
  appIcon: { width: 15.367, height: 15.367 },
});

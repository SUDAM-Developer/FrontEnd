import checkImage from '../../../assets/images/check_24.svg';
import arrowBackImage from '../../../assets/images/arrow_back.svg';
import { Image } from 'expo-image';
import { BottomDim } from '@/components/BottomDim';
import { padding } from '@/styles/measurement';
import { Fragment, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActionButton } from '@/components/ActionButton';
import { useSubmission } from '@/features/session-record/useSubmission';
import { copyText } from '@/utils/copyText';
import type { PaymentGuideData } from './types';
import { s } from './styles';
type Props = {
  data: PaymentGuideData;
  onBack: () => void;
  onLater: () => void;
  onRequestDeposit?: (signal: AbortSignal) => Promise<void>;
  initialRequested?: boolean;
  copySuccessMessage?: string;
  requestSuccessMessage?: string;
  totalLabel?: string;
  requestError?: string;
  onReload?: () => void;
  /** 화면에 들어오자마자 보여 줄 안내 */
  initialToast?: string;
  /** 다른 상품으로 바꾸는 안내. 설명이 있으면 카드, 없으면 링크로 보입니다. */
  offer?: { title: string; description?: string; onPress: () => void };
};
export function PaymentGuideScreen({
  data,
  onBack,
  onLater,
  onRequestDeposit,
  initialRequested = false,
  copySuccessMessage = '계좌를 복사했어요',
  requestSuccessMessage = '입금 확인을 요청했어요 · 확인되면 알림이 와요',
  totalLabel = '총 교육비',
  requestError,
  onReload,
  initialToast,
  offer,
}: Props) {
  const [toast, setToast] = useState<string | null>(initialToast ?? null);
  const [requested, setRequested] = useState(initialRequested);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copying = useSubmission();
  const submission = useSubmission();
  const insets = useSafeAreaInsets();
  useEffect(() => {
    if (initialToast) timer.current = setTimeout(() => setToast(null), 3500);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [initialToast]);
  function notify(text: string) {
    setToast(text);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 3500);
  }
  function copyAccount() {
    const value = data.account.clipboardText;
    if (!value) return;
    void copying.run(
      () => copyText(value),
      () => notify(copySuccessMessage),
    );
  }
  function requestDeposit() {
    if (!onRequestDeposit || submission.pending) return;
    // 이미 요청했으면 다시 보내지 않고 안내만 보여 줍니다.
    if (requested) return notify(requestSuccessMessage);
    void submission.run(onRequestDeposit, () => {
      setRequested(true);
      notify(requestSuccessMessage);
    });
  }
  return (
    <SafeAreaView edges={['top']} style={s.safe}>
      <View style={s.header}>
        <Pressable
          role="button"
          accessibilityLabel="뒤로 가기"
          disabled={submission.pending}
          onPress={onBack}
          hitSlop={10}
        >
          <Image source={arrowBackImage} style={s.backIcon} accessible={false} />
        </Pressable>
        <Text role="heading" style={s.headerTitle}>
          결제
        </Text>
        <View style={s.headerSpacer} />
      </View>
      <ScrollView contentContainerStyle={s.content} style={{ flex: 1 }}>
        <View style={s.section}>
          <View style={s.titleRow}>
            <Text role="heading" style={s.title}>
              {data.title}
            </Text>
          </View>
          <View style={s.card}>
            {data.products.map((product) => (
              <Fragment key={product.id}>
                <View style={s.product}>
                  <View style={s.productHeader}>
                    <Image source={checkImage} style={s.check} accessible={false} />
                    <Text style={s.productTitle}>{product.title}</Text>
                  </View>
                  <Text style={s.productDescription}>{product.description}</Text>
                </View>
                <View style={s.cardLine} />
              </Fragment>
            ))}
            <View style={s.priceRow}>
              <Text style={s.label}>결제 금액</Text>
              <Text style={s.price}>{data.productPrice.toLocaleString('ko-KR')}원</Text>
            </View>
          </View>
          {offer && !requested && (
            <Pressable
              role="button"
              disabled={submission.pending}
              onPress={offer.onPress}
              style={offer.description ? s.offerCard : s.offerLink}
            >
              <Text style={s.offerTitle}>{offer.title}</Text>
              {offer.description && <Text style={s.offerDescription}>{offer.description}</Text>}
            </Pressable>
          )}
        </View>
        <View style={s.divider} />
        <View style={s.section}>
          <View style={s.accountHeader}>
            <Text style={s.accountTitle}>계좌이체로 보내 주세요</Text>
            <Pressable
              role="button"
              accessibilityLabel="계좌 복사"
              disabled={!data.account.clipboardText || copying.pending}
              onPress={copyAccount}
              hitSlop={10}
              style={s.copy}
            >
              <Text
                style={[
                  s.copyText,
                  (!data.account.clipboardText || copying.pending) && s.disabledText,
                ]}
              >
                계좌 복사
              </Text>
            </Pressable>
          </View>
          <View style={s.accountCard}>
            <View style={s.totalRow}>
              <Text style={s.totalLabel}>{totalLabel}</Text>
              <Text style={s.total}>{data.transferAmount.toLocaleString('ko-KR')}원</Text>
            </View>
            <View style={[s.line, s.totalLine]} />
            <View style={s.accountRow}>
              <Text style={s.accountLabel}>입금자명</Text>
              <Text selectable style={s.accountValue}>
                {data.payerName}
              </Text>
            </View>
            <View style={s.line} />
            <View style={s.accountRow}>
              <Text style={s.accountLabel}>입금 계좌</Text>
              <Text selectable style={s.accountValue}>
                {data.account.bankName} {data.account.displayNumber} {data.account.holderName}
              </Text>
            </View>
          </View>
        </View>
        <View style={s.instructionsBox}>
          <Text style={s.instructions}>{data.instructions}</Text>
        </View>
      </ScrollView>
      <View style={[s.footer, { paddingBottom: Math.max(padding[20], insets.bottom) }]}>
        <BottomDim />
        {toast && (
          <View pointerEvents="none" style={s.toastSlot}>
            <View style={s.toast}>
              <Text role="status" style={s.toastText}>
                {toast}
              </Text>
            </View>
          </View>
        )}
        {copying.error && (
          <Text role="alert" style={s.error}>
            계좌를 복사하지 못했어요. 계좌 문구를 직접 선택해 복사해 주세요.
          </Text>
        )}
        {submission.error && (
          <Text role="alert" style={s.error}>
            {requestError ?? '입금 확인 요청을 보내지 못했어요. 다시 시도해 주세요.'}
          </Text>
        )}
        {submission.error && onReload && (
          <ActionButton label="결제 안내 다시 불러오기" variant="secondary" onPress={onReload} />
        )}
        {!onRequestDeposit && <Text style={s.error}>입금 확인 요청 API 연결을 준비 중이에요.</Text>}
        <ActionButton
          label="입금했어요"
          fullWidth
          loading={submission.pending}
          disabled={!onRequestDeposit}
          onPress={requestDeposit}
        />
        <ActionButton
          label="나중에 할게요"
          fullWidth
          variant="subtle"
          disabled={submission.pending}
          onPress={onLater}
        />
      </View>
    </SafeAreaView>
  );
}

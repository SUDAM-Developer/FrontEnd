import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { semantic } from '@/styles/colors';
import { BottomDim } from '@/components/BottomDim';
import { TextInput } from '@/components/TextInput';
import { ActionButton } from '@/components/ActionButton';
import { BottomSheet, useBottomSheet } from '@/components/BottomSheet';
import { apiMessage } from '@/hooks/useApiResource';
import { formatWonInput, nextWonDigits } from '@/utils/won';
import { FullPaymentConfirmDialog } from './FullPaymentConfirmDialog';
import { PaymentKakaoPreview } from './PaymentKakaoPreview';
import { sheet as s } from './styles';
import { canSharePaymentReminder, partialPaymentDelta, remainingAmount, won } from './types';
import type { IncomeInvoice } from './types';
type Props = {
  invoice: IncomeInvoice;
  onClose: () => void;
  onConfirm: (additionalAmount?: number) => Promise<IncomeInvoice>;
  onResend: (participantId: number) => Promise<void>;
};
export function PaymentSheet({ invoice, onClose, onConfirm, onResend }: Props) {
  const [step, setStep] = useState<'amount' | 'share'>('amount');
  const [sharing, setSharing] = useState(false);
  const [confirmFull, setConfirmFull] = useState(false);
  const [amount, setAmount] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saved, setSaved] = useState<IncomeInvoice | null>(null);
  const parents = (saved ?? invoice).parents ?? [];
  const [recipient, setRecipient] = useState<number | undefined>(
    parents.length === 1 ? parents[0].participantId : undefined,
  );
  const locked = useRef(false),
    active = useRef(true);
  const insets = useSafeAreaInsets();
  const bottomSheet = useBottomSheet();
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 3000);
    return () => clearTimeout(timer);
  }, [notice]);
  const delta = partialPaymentDelta(invoice, Number(amount));
  const full = Number(amount) === invoice.billedAmount;
  const valid = full || delta !== null;
  const current = saved ?? invoice;
  function close() {
    if (!locked.current) bottomSheet.close(onClose);
  }
  async function run(action: () => Promise<void>) {
    if (locked.current) return;
    locked.current = true;
    setPending(true);
    setError(null);
    try {
      await action();
    } catch (error) {
      if (active.current) setError(apiMessage(error));
    } finally {
      locked.current = false;
      if (active.current) setPending(false);
    }
  }
  const inputSave = () => {
    // 전액은 되돌릴 수 없어 확인 창을 한 번 거칩니다.
    if (full) return setConfirmFull(true);
    if (delta === null) return;
    void run(async () => {
      const result = await onConfirm(delta);
      if (!active.current) return;
      setSaved(result);
      setStep('share');
      setNotice('정산 현황에 일부 입금으로 기록되었어요');
    });
  };
  const partial = current.receivedAmount > 0;
  const canShare = canSharePaymentReminder(current);
  // 공유 창을 띄울 때 입금 시트가 함께 남아 터치와 포커스를 가로채지 않게 합니다.
  if (sharing) return null;
  return (
    <BottomSheet
      sheet={bottomSheet}
      accessibilityLabel={step === 'amount' ? '입금액 저장' : '교육비 입금 안내 공유'}
      dismissLabel="입금 확인 닫기"
      dismissDisabled={pending}
      onDismiss={close}
      busy={pending}
      style={[
        s.sheet,
        step === 'share' && s.shareSheet,
        { paddingBottom: Math.max(32, insets.bottom) },
      ]}
    >
      <KeyboardAvoidingView
        style={s.scroll}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {notice && (
          <View style={s.noticeSlot}>
            <View role="status" accessibilityLiveRegion="polite" style={s.noticeToast}>
              <Text style={s.notice}>{notice}</Text>
            </View>
          </View>
        )}
        <View style={[s.handleArea, step === 'share' && s.shareHandleArea]}>
          <View style={s.handle} />
        </View>
        <ScrollView
          style={[s.scroll, step === 'share' && s.shareScroll]}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={s.body}
        >
          {step === 'amount' ? (
            <>
              <Text role="heading" style={s.title}>
                수강료가 얼마나 들어왔나요?
              </Text>
              <Text style={s.description}>현재 받은 금액을 입력해주세요.</Text>
              <View style={s.sectionGap} />
              <Text style={s.label}>
                입금액<Text style={{ color: '#0070EF' }}>*</Text>
              </Text>
              <View style={s.field}>
                <TextInput
                  inset
                  accessibilityLabel="현재 받은 입금액"
                  value={formatWonInput(amount)}
                  onChangeText={(value) => {
                    setAmount(nextWonDigits(amount, value));
                    setError(null);
                  }}
                  editable={!pending}
                  inputMode="numeric"
                  keyboardType="number-pad"
                  placeholder="금액을 입력해주세요"
                  helperText={
                    invoice.receivedAmount > 0
                      ? `이미 확인한 ${won(invoice.receivedAmount)}을 포함한 총액을 입력해주세요.`
                      : undefined
                  }
                  errorMessage={
                    amount && !valid
                      ? invoice.receivedAmount > 0
                        ? `이미 확인한 금액보다 크고 청구 ${won(invoice.billedAmount)} 이하인 금액을 입력해주세요.`
                        : `청구 ${won(invoice.billedAmount)} 이하의 금액을 입력해주세요.`
                      : undefined
                  }
                />
              </View>
            </>
          ) : (
            <>
              <Text role="heading" style={[s.title, s.shareTitle]}>
                {partial ? '일부 입금된 금액 정산 안내' : '교육비 입금 안내'}
                {'\n'}카톡으로 공유할까요?
              </Text>
              <Text style={s.outstanding}>미입금액 {won(remainingAmount(current))}</Text>
              <View style={s.sectionGap} />
              <Text style={[s.label, s.shareLabel]}>카톡 미리보기</Text>
              <View style={s.field}>
                <PaymentKakaoPreview invoice={current} />
              </View>
              {parents.length > 1 && (
                <View role="radiogroup" accessibilityLabel="공유할 학부모" style={s.row}>
                  {parents.map((parent) => (
                    <Pressable
                      key={parent.participantId}
                      role="radio"
                      accessibilityState={{ selected: recipient === parent.participantId }}
                      disabled={pending}
                      onPress={() => setRecipient(parent.participantId)}
                      style={{ paddingVertical: 12 }}
                    >
                      <Text
                        style={{
                          color: recipient === parent.participantId ? '#0070EF' : '#848A91',
                        }}
                      >
                        {parent.label === 'MOTHER'
                          ? '어머니'
                          : parent.label === 'FATHER'
                            ? '아버지'
                            : '보호자'}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              )}
              {parents.length === 0 && (
                <Text style={s.description}>공유할 학부모가 연결되어 있지 않아요.</Text>
              )}
            </>
          )}
          {error && (
            <Text role="alert" style={s.error}>
              {error}
            </Text>
          )}
        </ScrollView>
        <View style={[s.cta, step === 'share' && s.shareCta]}>
          {step !== 'share' && <BottomDim color={semantic.surface.subtle} />}
          {step === 'amount' ? (
            <>
              <View style={s.row}>
                <View style={s.flex}>
                  <ActionButton
                    label="취소하기"
                    variant="neutral"
                    disabled={pending}
                    onPress={close}
                  />
                </View>
                <View style={s.flex}>
                  <ActionButton
                    label={error ? '다시 저장하기' : '저장하기'}
                    loading={pending}
                    disabled={!valid}
                    onPress={inputSave}
                  />
                </View>
              </View>
              {canShare && (
                <ActionButton
                  label="입금 안내 다시 보내기"
                  variant="text"
                  disabled={pending}
                  onPress={() => {
                    setError(null);
                    setStep('share');
                  }}
                />
              )}
            </>
          ) : (
            <>
              <ActionButton
                label={saved ? '전송하기' : '입금 안내 재전송하기'}
                loading={pending}
                disabled={!recipient || !canShare}
                onPress={() => {
                  if (!recipient || !canShare) return;
                  void run(async () => {
                    setSharing(true);
                    try {
                      await onResend(recipient);
                    } finally {
                      if (active.current) setSharing(false);
                    }
                  });
                }}
              />
              <ActionButton label="취소하기" variant="subtle" disabled={pending} onPress={close} />
            </>
          )}
        </View>
      </KeyboardAvoidingView>
      {confirmFull && (
        <FullPaymentConfirmDialog
          studentName={invoice.studentName}
          amount={invoice.billedAmount}
          onCancel={() => setConfirmFull(false)}
          onConfirm={() => {
            setConfirmFull(false);
            void run(async () => {
              await onConfirm();
            });
          }}
        />
      )}
    </BottomSheet>
  );
}

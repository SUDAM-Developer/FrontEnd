import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TextInput } from '@/components/TextInput';
import { ActionButton } from '@/components/ActionButton';
import { apiMessage } from '@/hooks/useApiResource';
import { formatWonInput, nextWonDigits } from '@/utils/won';
import { sheet as s } from './styles';
import { partialPaymentDelta, paymentReminderText, remainingAmount, won } from './types';
import type { IncomeInvoice } from './types';
type Props = {
  invoice: IncomeInvoice;
  onClose: () => void;
  onConfirm: (additionalAmount?: number) => Promise<IncomeInvoice>;
  onResend: (participantId: number) => Promise<void>;
};
export function PaymentSheet({ invoice, onClose, onConfirm, onResend }: Props) {
  const [step, setStep] = useState<'confirm' | 'partial' | 'share'>('confirm');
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
  const current = saved ?? invoice;
  function close() {
    if (!locked.current) onClose();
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
    if (delta === null) return;
    void run(async () => {
      const result = await onConfirm(delta);
      if (!active.current) return;
      setSaved(result);
      setStep('share');
      setNotice('정산 현황에 일부 입금으로 기록되었어요');
    });
  };
  return (
    <Modal transparent visible animationType="slide" onRequestClose={close}>
      <KeyboardAvoidingView
        style={s.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable
          role="button"
          accessibilityLabel="입금 확인 닫기"
          disabled={pending}
          onPress={close}
          style={s.dismiss}
        />
        <View
          role="dialog"
          accessibilityLabel={
            step === 'confirm'
              ? '입금 여부 확인'
              : step === 'partial'
                ? '일부 입금액 저장'
                : '일부 입금 안내 공유'
          }
          accessibilityViewIsModal
          style={[s.sheet, { paddingBottom: Math.max(8, insets.bottom) }]}
        >
          {notice && (
            <View style={s.noticeSlot}>
              <View role="status" accessibilityLiveRegion="polite" style={s.noticeToast}>
                <Text style={s.notice}>{notice}</Text>
              </View>
            </View>
          )}
          <View style={s.handleArea}>
            <View style={s.handle} />
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.body}>
            {step === 'confirm' ? (
              <>
                <Text role="heading" style={s.title}>
                  {invoice.studentName} 수강료가 입금됐나요?
                </Text>
                <Text style={s.description}>청구 {won(invoice.billedAmount)}</Text>
              </>
            ) : step === 'partial' ? (
              <>
                <Text role="heading" style={s.title}>
                  수강료가 얼마나 들어왔나요?
                </Text>
                <Text style={s.description}>현재 받은 금액을 입력해주세요</Text>
                <View style={{ height: 8 }} />
                <Text style={s.label}>
                  입금액<Text style={{ color: '#0070EF' }}>*</Text>
                </Text>
                <TextInput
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
                    amount && delta === null
                      ? `이미 확인한 금액보다 크고 청구 ${won(invoice.billedAmount)}보다 작은 금액을 입력해주세요.`
                      : undefined
                  }
                />
              </>
            ) : (
              <>
                <Text role="heading" style={s.title}>
                  일부 입금된 금액 정산 안내{'\n'}카톡으로 공유할까요?
                </Text>
                <Text style={{ color: '#FF5D22', fontSize: 14, fontWeight: '600' }}>
                  미입금액 {won(remainingAmount(current))}
                </Text>
                <View style={{ height: 12 }} />
                <Text style={s.label}>카톡 미리보기</Text>
                <View style={s.preview}>
                  <Text style={s.previewText}>{paymentReminderText(current)}</Text>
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
          <View style={s.cta}>
            {step === 'confirm' ? (
              <>
                <ActionButton
                  label="전액 입금 완료됐어요"
                  loading={pending}
                  onPress={() =>
                    void run(async () => {
                      await onConfirm();
                    })
                  }
                />
                <ActionButton
                  label="일부만 들어왔어요"
                  variant="text"
                  disabled={pending}
                  onPress={() => {
                    setStep('partial');
                    setError(null);
                  }}
                />
              </>
            ) : step === 'partial' ? (
              <View style={s.row}>
                <View style={s.flex}>
                  <ActionButton
                    label="취소하기"
                    variant="neutral"
                    disabled={pending}
                    onPress={() => {
                      setStep('confirm');
                      setError(null);
                    }}
                  />
                </View>
                <View style={s.flex}>
                  <ActionButton
                    label={error ? '다시 저장하기' : '저장하기'}
                    loading={pending}
                    disabled={delta === null}
                    onPress={inputSave}
                  />
                </View>
              </View>
            ) : (
              <>
                <ActionButton
                  label="전송하기"
                  loading={pending}
                  disabled={!recipient}
                  onPress={() => {
                    if (recipient) void run(() => onResend(recipient));
                  }}
                />
                <ActionButton label="취소하기" variant="text" disabled={pending} onPress={close} />
              </>
            )}
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActionButton } from '@/components/ActionButton';
import { BottomSheet, useBottomSheet } from '@/components/BottomSheet';
import { TextField } from '@/features/tutoring/FormFields';
import { useSubmission } from '@/features/session-record/useSubmission';
import { formatWonInput } from '@/utils/won';
import { nextFeeDigits, validFeeEdit } from './feeInput';
import { formatWon } from './types';
import { feeSheet as s } from './styles';
import type { FeeEdit } from './types';

type Props = {
  /** 지금 총 교육비 (원). 수정 전 금액으로 함께 넘깁니다. */
  currentTotal: number;
  onClose: () => void;
  onSave: (edit: FeeEdit, signal: AbortSignal) => Promise<void>;
  onSaved: (edit: FeeEdit) => void;
};

/** T-14 교육비 수정 시트 */
export function FeeEditSheet({ currentTotal, onClose, onSave, onSaved }: Props) {
  const [reason, setReason] = useState('');
  const [amount, setAmount] = useState(String(currentTotal));
  const submit = useSubmission();
  const insets = useSafeAreaInsets();
  const sheet = useBottomSheet();
  const canSave = validFeeEdit(amount, reason);

  const save = () => {
    if (!canSave || submit.pending) return;
    const edit = { previousTotal: currentTotal, total: Number(amount), reason: reason.trim() };
    void submit.run(
      (signal) => onSave(edit, signal),
      () => sheet.close(() => onSaved(edit)),
    );
  };

  return (
    <BottomSheet
      sheet={sheet}
      accessibilityLabel="교육비 수정"
      dismissLabel="교육비 수정 닫기"
      dismissDisabled={submit.pending}
      onDismiss={() => sheet.close(onClose)}
      style={[s.sheet, { paddingBottom: insets.bottom }]}
    >
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.scroll}>
        <View style={s.handleArea}>
          <View style={s.handle} />
        </View>
        <View style={s.body}>
          <View style={s.texts}>
            <Text role="heading" style={s.title}>
              교육비 수정사항을 저장할까요?
            </Text>
            <Text style={s.description}>수정 전 · 후 금액과 사유가 함께 저장돼요</Text>
            <Text style={s.description}>현재 교육비 {formatWon(currentTotal)}</Text>
          </View>
          <TextField
            label="금액"
            placeholder="금액을 입력해주세요"
            value={formatWonInput(amount)}
            onChangeText={(text) => setAmount(nextFeeDigits(amount, text))}
            keyboardType="number-pad"
            inputMode="numeric"
            editable={!submit.pending}
            errorMessage={
              amount !== '' && Number(amount) > 10000000
                ? '교육비는 0원부터 10,000,000원까지 입력해 주세요.'
                : undefined
            }
          />
          <TextField
            label="사유"
            value={reason}
            maxLength={200}
            onChangeText={setReason}
            placeholder="예: 교재비 15,000원 추가"
            editable={!submit.pending}
          />
          {submit.error && (
            <Text role="alert" style={s.error}>
              저장하지 못했어요. 입력한 내용을 유지했으니 다시 시도해 주세요.
            </Text>
          )}
        </View>
        <View style={s.cta}>
          <ActionButton
            label={submit.error ? '다시 저장하기' : '저장하기'}
            disabled={!canSave}
            loading={submit.pending}
            onPress={save}
          />
        </View>
      </ScrollView>
    </BottomSheet>
  );
}

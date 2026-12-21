import { Modal, StyleSheet, Text, View } from 'react-native';
import { ActionButton } from '@/components/ActionButton';
import { AppGraphic } from '@/components/AppGraphic';
import { won } from './types';

const title = '전액 입금으로 기록할까요?';

export function FullPaymentConfirmDialog({
  studentName,
  amount,
  onConfirm,
  onCancel,
}: {
  studentName: string;
  amount: number;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal transparent visible animationType="fade" onRequestClose={onCancel}>
      <View style={s.scrim}>
        <View role="dialog" accessibilityLabel={title} accessibilityViewIsModal style={s.dialog}>
          <AppGraphic name="caution" size={84} style={s.icon} />
          <Text role="heading" style={s.title}>
            {title}
          </Text>
          <Text style={s.warning}>확인 후에는 입금 상태를 되돌릴 수 없어요.</Text>
          <View style={s.summary}>
            <View style={s.row}>
              <Text style={s.label}>수강생</Text>
              <Text style={s.value}>{studentName}</Text>
            </View>
            <View style={s.row}>
              <Text style={s.label}>청구 금액</Text>
              <Text style={s.value}>{won(amount)}</Text>
            </View>
          </View>
          <ActionButton label="네, 기록할게요" size="M" fullWidth onPress={onConfirm} />
          <ActionButton
            label="다시 확인할게요"
            size="M"
            fullWidth
            variant="secondary"
            onPress={onCancel}
          />
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  scrim: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#2D303D80',
  },
  dialog: {
    width: '100%',
    maxWidth: 342,
    borderRadius: 16,
    backgroundColor: '#F8F8FC',
    padding: 24,
    gap: 8,
  },
  icon: { alignSelf: 'center' },
  title: { color: '#343845', fontSize: 20, fontWeight: '700', textAlign: 'center' },
  warning: { color: '#C44C16', fontSize: 14, lineHeight: 20, textAlign: 'center' },
  summary: {
    backgroundColor: '#F2F4F8',
    borderRadius: 4,
    marginVertical: 10,
    padding: 16,
    gap: 10,
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  label: { fontSize: 14, color: '#656B78' },
  value: { flexShrink: 1, fontSize: 14, fontWeight: '600', color: '#343845', textAlign: 'right' },
});

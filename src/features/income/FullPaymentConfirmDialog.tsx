import { Modal, StyleSheet, Text, View } from 'react-native';
import { ActionButton } from '@/components/ActionButton';
import { AppGraphic } from '@/components/AppGraphic';
import { semantic as c } from '@/styles/colors';
import { gap, padding, radius } from '@/styles/measurement';
import { typography as t } from '@/styles/typography';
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
          <View>
            <AppGraphic name="caution" style={s.icon} />
            <View style={s.heading}>
              <Text role="heading" style={s.title}>
                {title}
              </Text>
              <Text style={s.warning}>확인 후에는 입금 상태를 되돌릴 수 없어요.</Text>
            </View>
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
          </View>
          <View style={s.buttons}>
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
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  scrim: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: padding[24],
    backgroundColor: '#2D303D80',
  },
  dialog: {
    width: '100%',
    maxWidth: 342,
    borderRadius: radius.large,
    backgroundColor: c.surface.subtle,
    padding: padding[24],
    gap: gap[20],
  },
  icon: { alignSelf: 'center' },
  heading: { gap: gap[8], marginBottom: gap[20] },
  title: { ...t.heading[1].bold, color: c.text.default.neutral, textAlign: 'center' },
  warning: { ...t.body[4].medium, color: c.text.feedback.warning, textAlign: 'center' },
  summary: {
    backgroundColor: c.surface.default,
    borderRadius: radius.small,
    padding: padding[16],
    gap: gap[12],
  },
  buttons: { gap: gap[8] },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { ...t.body[4].medium, color: c.text.default.weak },
  value: {
    ...t.body[4].semiBold,
    flexShrink: 1,
    color: c.text.default.neutral,
    textAlign: 'right',
  },
});

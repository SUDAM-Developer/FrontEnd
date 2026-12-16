import { Modal, StyleSheet, Text, View } from 'react-native';
import { ActionButton } from '@/components/ActionButton';
import { semantic } from '@/styles/colors';
import { gap, padding, radius } from '@/styles/measurement';
import { typography } from '@/styles/typography';

/** 다시 만들면 직접 고친 내용이 사라지므로 먼저 확인합니다. */
export function RegenerateConfirm({
  visible,
  onConfirm,
  onCancel,
}: {
  visible: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={s.scrim}>
        <View role="dialog" aria-label="소개서 다시 만들기" style={s.dialog}>
          <Text style={s.message}>다시 만들면 직접 고친 내용이 사라져요. 계속할까요?</Text>
          <ActionButton label="다시 만들기" fullWidth onPress={onConfirm} />
          <ActionButton label="취소" variant="neutral" fullWidth onPress={onCancel} />
        </View>
      </View>
    </Modal>
  );
}

/** 생성이 끝날 때까지 화면 조작을 막습니다. */
export function GeneratingOverlay({ visible }: { visible: boolean }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={() => {}}>
      <View style={s.scrim}>
        <View style={s.dialog}>
          <Text role="status" style={s.message}>
            {'소개서를 만들고 있어요.\n최대 30초 정도 걸릴 수 있어요.'}
          </Text>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  scrim: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: padding[24],
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  dialog: {
    width: '100%',
    maxWidth: 342,
    gap: gap[8],
    padding: padding[24],
    borderRadius: radius.medium,
    backgroundColor: semantic.surface.input,
  },
  message: { ...typography.body[1].bold, textAlign: 'center', color: semantic.text.default.strong },
});

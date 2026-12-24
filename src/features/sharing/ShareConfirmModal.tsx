import { Image } from 'expo-image';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { semantic } from '@/styles/colors';
import { gap, padding, radius } from '@/styles/measurement';
import { typography } from '@/styles/typography';
import graphicImage from '../../../assets/images/graphics/kakao-message.svg';
import type { ShareDialog } from './ShareSheet';

type ShareConfirmModalProps = {
  dialog: ShareDialog;
  onConfirm: () => void;
  onClose: () => void;
};

/** 공유 창을 연 뒤 실제로 보냈는지 확인하는 모달입니다. */
export function ShareConfirmModal({ dialog, onConfirm, onClose }: ShareConfirmModalProps) {
  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose}>
      <View style={s.scrim}>
        <View
          role="dialog"
          accessibilityViewIsModal
          accessibilityLabel="카카오톡 발송 확인"
          aria-busy={dialog.busy}
          style={s.modal}
        >
          <ScrollView bounces={false} contentContainerStyle={s.content}>
            <View style={s.body}>
              <Image source={graphicImage} style={s.graphic} accessible={false} />
              <View style={s.text}>
                <Text role="heading" style={s.title}>
                  카카오톡 알림이 왔나요?
                </Text>
                <Text style={s.description}>
                  {
                    '카카오톡에서 실제로 보냈다면 아래 버튼을\n눌러주세요. 공유창을 여는 것만으로는 보냄으로\n처리하지 않아요.'
                  }
                </Text>
                {dialog.error ? (
                  <Text role="alert" style={s.error}>
                    {dialog.error}
                  </Text>
                ) : null}
              </View>
            </View>
            <View style={s.buttons}>
              <Pressable
                role="button"
                accessibilityLabel="닫기"
                disabled={dialog.busy}
                onPress={onClose}
                style={s.button}
              >
                <Text style={s.closeLabel}>닫기</Text>
              </Pressable>
              {!dialog.confirmationBlocked && (
                <Pressable
                  role="button"
                  accessibilityLabel="보냈어요"
                  disabled={dialog.busy}
                  aria-busy={dialog.busy}
                  onPress={onConfirm}
                  style={({ pressed }) => [
                    s.button,
                    s.confirm,
                    (pressed || dialog.busy) && s.confirmPressed,
                  ]}
                >
                  <Text style={s.confirmLabel}>보냈어요</Text>
                </Pressable>
              )}
            </View>
          </ScrollView>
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
    backgroundColor: '#2D303D80',
  },
  modal: {
    width: '100%',
    maxWidth: 342,
    maxHeight: '100%',
    borderRadius: radius.large,
    backgroundColor: semantic.surface.subtle,
    overflow: 'hidden',
  },
  content: { gap: gap[28], padding: padding[24] },
  body: { alignItems: 'center', gap: gap[12] },
  graphic: { width: 100, height: 100 },
  text: { alignSelf: 'stretch', gap: gap[8] },
  title: {
    ...typography.heading[1].bold,
    textAlign: 'center',
    color: semantic.text.default.neutral,
  },
  description: {
    ...typography.body[4].medium,
    textAlign: 'center',
    color: semantic.text.default.weak,
  },
  error: {
    ...typography.caption[1].medium,
    textAlign: 'center',
    color: semantic.text.feedback.alert,
  },
  buttons: { flexDirection: 'row', gap: gap[4] },
  button: {
    flex: 1,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.small,
    backgroundColor: semantic.surface.default,
  },
  confirm: { backgroundColor: semantic.action.default },
  confirmPressed: { backgroundColor: semantic.action.pressed },
  closeLabel: { ...typography.body[4].semiBold, color: semantic.text.brand.assistive },
  confirmLabel: { ...typography.body[4].semiBold, color: semantic.text.default.inverse },
});

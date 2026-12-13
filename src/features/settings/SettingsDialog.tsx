import { useRef, useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { ActionButton } from '@/components/ActionButton';
import { semantic } from '@/styles/colors';
import { gap, padding, radius } from '@/styles/measurement';
import { typography } from '@/styles/typography';

type SettingsDialogProps = {
  title: string;
  body: string;
  /** 없으면 확인 버튼만 있는 안내로 표시합니다. */
  onConfirm?: () => Promise<void>;
  onClose: () => void;
};

export function SettingsDialog({ title, body, onConfirm, onClose }: SettingsDialogProps) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const locked = useRef(false);

  async function confirm() {
    if (!onConfirm || locked.current) return;
    locked.current = true;
    setBusy(true);
    setFailed(false);
    try {
      await onConfirm();
      onClose();
    } catch {
      setFailed(true);
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!locked.current) onClose();
      }}
    >
      <View style={s.overlay}>
        <View accessibilityViewIsModal style={s.dialog}>
          <Text role="heading" style={s.title}>
            {title}
          </Text>
          <Text style={s.body}>{body}</Text>
          {failed && (
            <Text role="alert" style={s.error}>
              처리하지 못했어요. 다시 시도해 주세요.
            </Text>
          )}
          {onConfirm ? (
            <View style={s.actions}>
              <View style={s.action}>
                <ActionButton label="취소" variant="neutral" disabled={busy} onPress={onClose} />
              </View>
              <View style={s.action}>
                <ActionButton label="확인" loading={busy} onPress={() => void confirm()} />
              </View>
            </View>
          ) : (
            <ActionButton label="확인" onPress={onClose} />
          )}
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: padding[24],
    backgroundColor: 'rgba(45, 48, 61, 0.5)',
  },
  dialog: {
    width: '100%',
    maxWidth: 342,
    padding: padding[24],
    gap: gap[16],
    borderRadius: radius.large,
    backgroundColor: semantic.surface.subtle,
  },
  title: { ...typography.heading[1].bold, color: semantic.text.default.strong },
  body: { ...typography.body[4].medium, color: semantic.text.default.weak },
  error: { ...typography.caption[1].medium, color: semantic.text.feedback.alert },
  actions: { flexDirection: 'row', gap: gap[8] },
  action: { flex: 1 },
});

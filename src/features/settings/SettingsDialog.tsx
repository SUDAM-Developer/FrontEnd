import { useRef, useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { ActionButton } from '@/components/ActionButton';
import { AppGraphic } from '@/components/AppGraphic';
import type { AppGraphicName } from '@/components/AppGraphic';
import { semantic } from '@/styles/colors';
import { gap, padding, radius } from '@/styles/measurement';
import { typography } from '@/styles/typography';

type SettingsDialogProps = {
  title: string;
  graphic?: AppGraphicName;
  body: string;
  /** 없으면 확인 버튼만 있는 안내로 표시합니다. */
  onConfirm?: () => Promise<void>;
  onClose: () => void;
};

export function SettingsDialog({ title, body, graphic, onConfirm, onClose }: SettingsDialogProps) {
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
        <View accessibilityViewIsModal style={[s.dialog, graphic && s.graphicDialog]}>
          <View style={s.content}>
            {graphic && <AppGraphic name={graphic} size={100} style={s.graphic} />}
            <View style={s.copy}>
              <Text role="heading" style={[s.title, graphic && s.centered]}>
                {title}
              </Text>
              <Text style={[s.body, graphic && s.centered]}>{body}</Text>
            </View>
          </View>
          {failed && (
            <Text role="alert" style={s.error}>
              처리하지 못했어요. 다시 시도해 주세요.
            </Text>
          )}
          {onConfirm ? (
            <View style={[s.actions, graphic && { gap: gap[4] }]}>
              <View style={s.action}>
                <ActionButton
                  fullWidth
                  label={graphic ? '취소하기' : '취소'}
                  size={graphic ? 'M' : 'L'}
                  variant={graphic ? 'secondary' : 'neutral'}
                  disabled={busy}
                  onPress={onClose}
                />
              </View>
              <View style={s.action}>
                <ActionButton
                  fullWidth
                  label={graphic ? '확인하기' : '확인'}
                  size={graphic ? 'M' : 'L'}
                  loading={busy}
                  onPress={() => void confirm()}
                />
              </View>
            </View>
          ) : (
            <ActionButton
              fullWidth
              label={graphic ? '확인하기' : '확인'}
              size={graphic ? 'M' : 'L'}
              onPress={onClose}
            />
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
  graphicDialog: { gap: gap[28] },
  content: { gap: gap[12] },
  copy: { gap: gap[8] },
  centered: { textAlign: 'center' },
  graphic: { alignSelf: 'center' },
  title: { ...typography.heading[1].bold, color: semantic.text.default.neutral },
  body: { ...typography.body[4].medium, color: semantic.text.default.weak },
  error: { ...typography.caption[1].medium, color: semantic.text.feedback.alert },
  actions: { flexDirection: 'row', gap: gap[8] },
  action: { flex: 1 },
});

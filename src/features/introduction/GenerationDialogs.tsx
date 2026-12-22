import { useEffect, useState } from 'react';
import { Animated, Easing, Modal, Platform, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import trackImage from '../../../assets/images/spinner_track_80.svg';
import arcImage from '../../../assets/images/spinner_arc.svg';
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

/** 생성이 끝날 때까지 화면 조작을 막습니다. 취소하면 기다리던 요청을 멈춥니다. */
export function GeneratingOverlay({
  visible,
  onCancel,
}: {
  visible: boolean;
  onCancel: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={s.scrim}>
        <View role="dialog" aria-label="소개서 만드는 중" style={s.loading}>
          <View style={s.progress}>
            <Spinner />
            <View style={s.texts}>
              <Text role="status" style={s.loadingTitle}>
                소개서를 만들고 있어요
              </Text>
              <Text style={s.loadingText}>최대 30초 정도 걸릴 수 있어요.</Text>
            </View>
          </View>
          <ActionButton
            label="취소하기"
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

function Spinner() {
  const [turn] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(turn, {
        toValue: 1,
        duration: 1000,
        easing: Easing.linear,
        useNativeDriver: Platform.OS !== 'web',
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [turn]);
  const rotate = turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  return (
    <View style={s.spinner} aria-hidden>
      <Image source={trackImage} style={s.spinner} />
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ rotate }] }]}>
        <Image source={arcImage} style={s.arc} />
      </Animated.View>
    </View>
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
  loading: {
    width: '100%',
    maxWidth: 342,
    gap: 28,
    padding: padding[24],
    borderRadius: radius.large,
    backgroundColor: semantic.surface.subtle,
  },
  progress: { alignItems: 'center', gap: gap[12] },
  spinner: { width: 80, height: 80 },
  // 시안의 발광까지 포함한 호 이미지의 위치입니다.
  arc: { position: 'absolute', left: 28, top: -11.8, width: 64, height: 79.5 },
  texts: { alignSelf: 'stretch', gap: gap[8] },
  loadingTitle: {
    ...typography.heading[1].bold,
    textAlign: 'center',
    color: semantic.text.default.neutral,
  },
  loadingText: {
    ...typography.body[4].medium,
    textAlign: 'center',
    color: semantic.text.default.weak,
  },
});

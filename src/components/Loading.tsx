import loadingImage from '../../assets/images/loading.svg';
import { useEffect, useState } from 'react';
import { Animated, Easing, Modal, Platform, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { semantic } from '@/styles/colors';
import { radius } from '@/styles/measurement';

const BOX_WIDTH = 120;
const BOX_HEIGHT = 130;
const SPINNER_SIZE = 80;
// SVG에 그림자 여백이 포함되어 있어 원(80)보다 이미지가 큽니다. (원 80 / 이미지 104)
const SPINNER_IMAGE_SIZE = (SPINNER_SIZE * 104) / 80;
const ROTATION_MS = 1000;

/** 도는 로딩 그림입니다. 화면 안 로딩에도 함께 씁니다. */
export function Spinner() {
  const [rotation] = useState(() => new Animated.Value(0));

  useEffect(() => {
    rotation.setValue(0);
    const loop = Animated.loop(
      Animated.timing(rotation, {
        toValue: 1,
        duration: ROTATION_MS,
        easing: Easing.linear,
        useNativeDriver: Platform.OS !== 'web',
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [rotation]);

  const rotate = rotation.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  return (
    <View role="progressbar" aria-busy accessibilityLabel="로딩 중" style={s.box}>
      <Animated.View style={{ transform: [{ rotate }] }}>
        <Image source={loadingImage} style={s.spinner} loading="eager" />
      </Animated.View>
    </View>
  );
}

/** 금방 끝나는 조회에는 아무것도 보이지 않아, 로딩 표시가 번쩍이지 않게 합니다. */
const SPINNER_DELAY_MS = 300;

/** 앞 단계의 로딩이 사라진 직후면 이어서 보여 줘, 사이에 빈 화면이 끼지 않게 합니다. */
const SPINNER_HANDOFF_MS = 100;
let spinnerHiddenAt = -SPINNER_HANDOFF_MS;

export function DelayedSpinner() {
  const [shown, setShown] = useState(() => Date.now() - spinnerHiddenAt < SPINNER_HANDOFF_MS);
  useEffect(() => {
    if (!shown) {
      const timer = setTimeout(() => setShown(true), SPINNER_DELAY_MS);
      return () => clearTimeout(timer);
    }
    return () => {
      spinnerHiddenAt = Date.now();
    };
  }, [shown]);
  return <View style={s.center}>{shown ? <Spinner /> : null}</View>;
}

export type LoadingProps = {
  visible: boolean;
};

/** 화면 가운데에 로딩 상자를 띄우고, 로딩 중에는 뒤쪽 화면을 누를 수 없게 막습니다. */
export function Loading({ visible }: LoadingProps) {
  return (
    <>
      {/*
        로딩은 카카오 로그인처럼 페이지를 옮기기 직전에 뜨는 경우가 많습니다.
        그때 이미지를 처음 받으면 요청이 취소돼 깨진 이미지(?)로 보이므로, 화면에 들어올 때 미리 받아 둡니다.
      */}
      {!visible && (
        <Image source={loadingImage} style={s.preload} loading="eager" accessible={false} />
      )}
      <Modal visible={visible} transparent animationType="none" onRequestClose={() => {}}>
        <View style={s.overlay}>
          <Spinner />
        </View>
      </Modal>
    </>
  );
}

const s = StyleSheet.create({
  center: { alignItems: 'center' },
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  box: {
    width: BOX_WIDTH,
    height: BOX_HEIGHT,
    borderRadius: radius.medium,
    backgroundColor: semantic.surface.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spinner: { width: SPINNER_IMAGE_SIZE, height: SPINNER_IMAGE_SIZE },
  preload: { position: 'absolute', width: 1, height: 1, opacity: 0, pointerEvents: 'none' },
});

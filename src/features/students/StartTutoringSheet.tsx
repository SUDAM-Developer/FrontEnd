import { useState } from 'react';
import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActionButton } from '@/components/ActionButton';
import { BottomSheet, useBottomSheet } from '@/components/BottomSheet';
import { sheet as s } from './styles';

/** 새 과외를 시작하는 방법을 고르는 시트 */
export function StartTutoringSheet({
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: () => void;
}) {
  const bottomSheet = useBottomSheet();
  const insets = useSafeAreaInsets();
  const [notice, setNotice] = useState(false);
  return (
    <BottomSheet
      sheet={bottomSheet}
      accessibilityLabel="새 과외 시작"
      dismissLabel="새 과외 시작 닫기"
      onDismiss={() => bottomSheet.close(onClose)}
      style={s.sheet}
    >
      <View style={s.handleArea}>
        <View style={s.handle} />
      </View>
      <View style={s.texts}>
        <Text role="heading" style={s.title}>
          새 과외를 어떻게 시작할까요?
        </Text>
        <Text style={s.description}>
          학생 정보를 넣으면 커리큘럼 초안을 받고(커리큘럼 이용권), 그대로 과외 만들기로 이어져요.
          학생이 2명이 되면 구독이 필요해요.
        </Text>
        {notice && (
          <Text role="alert" style={s.notice}>
            커리큘럼 생성은 연결 준비 중이에요. 이용권 조회·연장은 이용권 화면에서 확인할 수 있어요.
          </Text>
        )}
      </View>
      <View style={[s.actions, { paddingBottom: Math.max(insets.bottom, 52) }]}>
        {/* TODO: T-26 학생 정보 입력 화면이 생기면 이동으로 바꿉니다. */}
        <ActionButton label="학생 정보로 커리큘럼 받기" onPress={() => setNotice(true)} />
        <ActionButton
          label="커리큘럼 이용권 보기"
          variant="secondary"
          onPress={() =>
            bottomSheet.close(() => {
              onClose();
              router.push('/curriculum');
            })
          }
        />
        <ActionButton
          label="바로 과외 만들기"
          variant="secondary"
          onPress={() =>
            bottomSheet.close(() => {
              onClose();
              onCreate();
            })
          }
        />
      </View>
    </BottomSheet>
  );
}

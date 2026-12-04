import { useState } from 'react';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { ActionButton } from '@/components/ActionButton';
import { CAN_PREVIEW } from '@/config/review';
import { semantic } from '@/styles/colors';
import { gap, padding, radius } from '@/styles/measurement';
import { typography } from '@/styles/typography';
import { IntroductionInputScreen } from './IntroductionInputScreen';
import type { IntroductionInput } from './input';

/** 시안에 그려진 선택 상태입니다. 화면 비교에만 사용합니다. */
const filledInput: IntroductionInput = {
  school: '이화여대 영어교육과',
  status: '재학생',
  experiences: ['학원 조교'],
  strengths: ['학교 기출 분석'],
  lessonStyles: ['내신 대비'],
  targets: ['초등'],
  fits: ['상위권 굳히기'],
  achievement: '',
};

export function InputPreview() {
  const { state } = useLocalSearchParams<{ state?: string }>();
  const router = useRouter();
  const [submitted, setSubmitted] = useState(false);
  if (!CAN_PREVIEW) return <Redirect href="/home" />;
  return (
    <>
      <IntroductionInputScreen
        key={state}
        initialInput={state === 'filled' ? filledInput : undefined}
        referenceCount="N"
        onBack={() => {
          if (router.canGoBack()) router.back();
          else router.replace('/dev/preparation-home');
        }}
        onSubmit={() => setSubmitted(true)}
      />
      <Modal
        visible={submitted}
        transparent
        animationType="fade"
        onRequestClose={() => setSubmitted(false)}
      >
        <View style={s.overlay}>
          <View style={s.dialog}>
            <Text style={s.body}>
              미리보기예요. 진단 결과 화면은 아직 연결되지 않았고, 입력한 내용은 저장하지 않아요.
            </Text>
            <ActionButton label="확인" onPress={() => setSubmitted(false)} />
          </View>
        </View>
      </Modal>
    </>
  );
}

const s = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: padding[24],
    backgroundColor: '#0006',
  },
  dialog: {
    width: '100%',
    maxWidth: 342,
    gap: gap[24],
    padding: padding[24],
    borderRadius: radius.medium,
    backgroundColor: semantic.surface.input,
  },
  body: { ...typography.body[4].regular, color: semantic.text.default.neutral },
});

import arrowBackImage from '../../../assets/images/arrow_back.svg';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomDim } from '@/components/BottomDim';
import { ActionButton } from '@/components/ActionButton';
import { Loading } from '@/components/Loading';
import { ProgressBar } from '@/components/ProgressBar';
import { semantic } from '@/styles/colors';
import { gap, padding, radius } from '@/styles/measurement';
import { typography } from '@/styles/typography';

export const TOTAL_STEPS = 5;

/** 앞 단계에서 미리 채워 둔 정보의 출처. 출처에 따라 안내 문구가 달라집니다. */
export type PrefillSource = 'lastTutoring' | 'curriculum';

const PREFILL_NOTICE: Record<PrefillSource, string> = {
  lastTutoring: '지난 과외 계좌를 불러왔어요.',
  curriculum: '커리큘럼에서 학생 정보, 교재, 요일을 채워두었어요.',
};

export const isPrefillSource = (value: unknown): value is PrefillSource =>
  value === 'lastTutoring' || value === 'curriculum';

/** 앞 단계에서 정보를 불러왔다고 알려 주는 파란 안내 상자 */
export function PrefillNotice({ source }: { source: PrefillSource }) {
  return (
    <View style={s.inlineMessage}>
      <Text style={s.inlineMessageText}>{PREFILL_NOTICE[source]}</Text>
    </View>
  );
}

export type TutoringFormLayoutProps = {
  step: number;
  /** 진행 막대 아래에 보여 줄 화면 제목 (예: 정산방식) */
  heading?: string;
  /** 없으면 안내 메시지를 보여 주지 않습니다. */
  prefillSource?: PrefillSource;
  canProceed: boolean;
  submitting: boolean;
  onNext: () => void;
  /** 있으면 뒤로 가기 버튼이 이전 화면 대신 이 동작을 합니다. */
  onBack?: () => void;
  /** 하단 버튼 글자. 기본값은 "다음" */
  ctaLabel?: string;
  /** false면 로딩 중에 가운데 로딩 카드 없이 버튼만 로딩으로 바뀝니다. */
  loadingOverlay?: boolean;
  /** 값이 있으면 하단 버튼 위에 토스트로 보여 줍니다. */
  toast?: string;
  /** 하단 버튼 바로 위에 보여 줄 작은 안내 문구 */
  helpText?: string;
  beforeAction?: ReactNode;
  children: ReactNode;
};

/** 과외 만들기 단계 화면의 공통 틀 (헤더, 진행 막대, 안내 메시지, 다음 버튼, 로딩) */
export function TutoringFormLayout({
  step,
  heading,
  prefillSource,
  canProceed,
  submitting,
  onNext,
  onBack,
  ctaLabel = '다음',
  loadingOverlay = true,
  toast,
  helpText,
  beforeAction,
  children,
}: TutoringFormLayoutProps) {
  const back = () => {
    if (submitting) return;
    if (onBack) onBack();
    else if (router.canGoBack()) router.back();
    else router.replace('/home');
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} style={s.safe}>
      <View style={s.phone}>
        <View style={s.navBar}>
          <Pressable
            role="button"
            accessibilityLabel="뒤로 가기"
            disabled={submitting}
            onPress={back}
            hitSlop={8}
          >
            <Image source={arrowBackImage} style={s.icon} />
          </Pressable>
          <Text role="heading" style={s.title}>
            과외 만들기
          </Text>
          <View style={s.icon} />
        </View>

        <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
          <ProgressBar step={step} total={TOTAL_STEPS} stretch />

          {heading ? (
            <Text role="heading" style={s.heading}>
              {heading}
            </Text>
          ) : null}

          {prefillSource ? <PrefillNotice source={prefillSource} /> : null}

          <View style={[s.form, heading && s.formUnderHeading]}>{children}</View>
        </ScrollView>

        <View style={s.cta}>
          <BottomDim />
          {toast ? (
            <View pointerEvents="none" style={s.toastSlot}>
              <View role="alert" accessibilityLiveRegion="assertive" style={s.toast}>
                <Text style={s.toastText}>{toast}</Text>
              </View>
            </View>
          ) : null}
          {helpText ? <Text style={s.helpText}>{helpText}</Text> : null}
          {beforeAction}
          <ActionButton
            label={ctaLabel}
            disabled={!canProceed}
            loading={submitting}
            onPress={() => {
              if (canProceed) onNext();
            }}
          />
        </View>
      </View>
      <Loading visible={loadingOverlay && submitting} />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, alignItems: 'center', backgroundColor: semantic.surface.input },
  // 웹에서는 휴대폰 너비(최대 440)로 가운데 정렬하고, 상태바 높이만큼 위를 띄웁니다.
  phone: { flex: 1, width: '100%', maxWidth: 440 },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: padding[24],
    paddingVertical: padding[12],
  },
  icon: { width: 24, height: 24 },
  title: {
    ...typography.body[1].bold,
    textAlign: 'center',
    color: semantic.text.default.strong,
  },
  content: {
    paddingHorizontal: padding[24],
    gap: gap[8],
  },
  inlineMessage: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: gap[4],
    paddingHorizontal: padding[12],
    paddingVertical: padding[8],
    borderRadius: radius.small,
    backgroundColor: semantic.surface.focused,
  },
  inlineMessageText: {
    ...typography.caption[1].medium,
    color: semantic.text.brand.assistive,
  },
  // 진행 막대와 제목 사이는 12px입니다. (content gap 8 + 4)
  heading: {
    ...typography.heading[1].bold,
    color: semantic.text.default.strong,
    paddingTop: padding[4],
    paddingBottom: padding[12],
  },
  form: { paddingVertical: padding[12], gap: gap[20] },
  // 제목 바로 아래에서 입력 묶음이 시작합니다. (content gap 8을 빼서 0으로 맞춥니다)
  formUnderHeading: { paddingTop: 0, marginTop: -gap[8] },
  // 토스트 아래쪽이 버튼 위쪽에서 12px 떨어지도록 CTA 위로 띄웁니다. (토스트 32 + 12 - CTA 위 여백 20)
  toastSlot: { position: 'absolute', top: -24, left: 0, right: 0, alignItems: 'center' },
  toast: {
    backgroundColor: semantic.surface.inverse,
    borderRadius: radius.full,
    paddingHorizontal: padding[12],
    paddingVertical: padding[8],
    // PushBanner와 같은 그림자입니다.
    boxShadow: '0px 4px 8px rgba(0, 0, 0, 0.18)',
    elevation: 6,
  },
  toastText: { ...typography.caption[1].regular, color: semantic.text.default.inverse },
  helpText: {
    ...typography.caption[1].medium,
    color: semantic.text.default.weak,
    textAlign: 'center',
  },
  cta: {
    gap: gap[12],
    paddingHorizontal: padding[24],
    paddingTop: padding[20],
    paddingBottom: padding[20],
    backgroundColor: semantic.surface.input,
  },
});

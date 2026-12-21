import { useCallback, useState } from 'react';
import { Linking, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BottomSheet, useBottomSheet } from '@/components/BottomSheet';
import { ActionButton } from '@/components/ActionButton';
import { getCalendarSubscription } from '@/apis/calendarSubscription';
import { useApiResource } from '@/hooks/useApiResource';
import { semantic } from '@/styles/colors';
import { gap, padding, radius } from '@/styles/measurement';
import { typography } from '@/styles/typography';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
export function CalendarSubscriptionSheet({
  onClose,
  onOpened,
  loadSubscription = getCalendarSubscription,
  studentName,
}: {
  onClose: () => void;
  onOpened: (provider: string) => void;
  loadSubscription?: typeof getCalendarSubscription;
  /** 학부모 링크처럼 학생 한 명의 일정만 구독할 때 씁니다. */
  studentName?: string;
}) {
  const sheet = useBottomSheet();
  const insets = useSafeAreaInsets();
  const [error, setError] = useState('');
  const [opening, setOpening] = useState(false);
  const { state, retry } = useApiResource(
    useCallback((signal: AbortSignal) => loadSubscription(signal), [loadSubscription]),
  );
  const subscription = state.status === 'ready' ? state.data : null;

  function open(provider: '구글' | '애플') {
    if (!subscription || opening) return;
    const url = provider === '구글' ? subscription.googleUrl : subscription.webcalUrl;
    setError('');
    if (Platform.OS === 'web') {
      if (provider === '구글') {
        // 조회를 마친 뒤 사용자 클릭 안에서 직접 열어 팝업 차단을 피합니다.
        const tab = window.open(url, '_blank');
        if (!tab) {
          setError('새 창이 차단됐어요. 팝업을 허용하고 다시 눌러 주세요.');
          return;
        }
        tab.opener = null;
      } else window.location.assign(url);
      sheet.close(() => onOpened(provider));
    } else {
      setOpening(true);
      void Linking.openURL(url)
        .then(() => sheet.close(() => onOpened(provider)))
        .catch(() => {
          setError('캘린더를 열지 못했어요. 캘린더 앱 설치 여부를 확인해 주세요.');
          setOpening(false);
        });
    }
  }
  return (
    <BottomSheet
      sheet={sheet}
      accessibilityLabel="내 캘린더에 추가"
      dismissLabel="캘린더 안내 닫기"
      dismissDisabled={opening}
      onDismiss={() => sheet.close(onClose)}
      style={[s.sheet, { paddingBottom: insets.bottom }]}
    >
      <View style={s.handle} />
      <ScrollView>
        <View style={s.text}>
          <Text role="heading" style={s.title}>
            내 캘린더에 추가
          </Text>
          <Text style={s.description}>
            {`${studentName ? `${studentName} 학생` : '수담'}의 수업, 휴강, 보강 일정을 구독해요.\n바뀌면 자동으로 따라가요.`}
          </Text>
        </View>
        <View style={s.cta}>
          <View style={s.buttons}>
            <View style={s.button}>
              <ActionButton
                label="구글 캘린더"
                variant="secondary"
                disabled={!subscription || opening}
                onPress={() => open('구글')}
              />
            </View>
            <View style={s.button}>
              <ActionButton
                label="애플 캘린더"
                disabled={!subscription || opening}
                onPress={() => open('애플')}
              />
            </View>
          </View>
          <View style={s.status}>
            {state.status === 'loading' && (
              <Text role="status" style={s.description}>
                구독 링크를 준비하고 있어요.
              </Text>
            )}
            {(error || state.status === 'error') && (
              <Text role="alert" style={s.error}>
                {error || (state.status === 'error' ? state.message : '')}
              </Text>
            )}
            {state.status === 'error' && (
              <ActionButton label="구독 링크 다시 불러오기" variant="text" onPress={retry} />
            )}
          </View>
        </View>
      </ScrollView>
    </BottomSheet>
  );
}
const s = StyleSheet.create({
  sheet: {
    width: '100%',
    maxWidth: 390,
    maxHeight: '95%',
    backgroundColor: semantic.surface.subtle,
    borderTopLeftRadius: radius.large,
    borderTopRightRadius: radius.large,
  },
  handle: {
    width: 56,
    height: 4,
    borderRadius: radius.full,
    backgroundColor: semantic.border.default,
    alignSelf: 'center',
    marginVertical: padding[12],
  },
  text: { marginTop: gap[12], paddingHorizontal: padding[24], gap: gap[8] },
  title: {
    ...typography.heading[1].bold,
    color: semantic.text.default.normal,
  },
  description: { ...typography.body[4].medium, color: semantic.text.default.weak },
  cta: {
    marginTop: gap[12],
    paddingHorizontal: padding[24],
    paddingVertical: padding[20],
    gap: gap[8],
    backgroundColor: semantic.surface.input,
  },
  buttons: { flexDirection: 'row', gap: 6, paddingHorizontal: padding[4] },
  button: { flex: 1 },
  status: { minHeight: 24, gap: gap[8] },
  error: { fontSize: 13, lineHeight: 19, color: '#C43434', textAlign: 'center' },
});

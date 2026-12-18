import { useCallback, useState } from 'react';
import { Linking, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BottomSheet, useBottomSheet } from '@/components/BottomSheet';
import { ActionButton } from '@/components/ActionButton';
import { getCalendarSubscription } from '@/apis/calendarSubscription';
import type {
  CalendarSubscription,
  reissueCalendarSubscription,
} from '@/apis/calendarSubscription';
import { useSubmission } from '@/features/session-record/useSubmission';
import { useApiResource } from '@/hooks/useApiResource';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
export function CalendarSubscriptionSheet({
  onClose,
  onOpened,
  reissueSubscription,
  loadSubscription = getCalendarSubscription,
}: {
  onClose: () => void;
  onOpened: (provider: string) => void;
  reissueSubscription?: typeof reissueCalendarSubscription;
  loadSubscription?: typeof getCalendarSubscription;
}) {
  const sheet = useBottomSheet();
  const insets = useSafeAreaInsets();
  const [error, setError] = useState('');
  const [opening, setOpening] = useState(false);
  const { state, retry } = useApiResource(
    useCallback((signal: AbortSignal) => loadSubscription(signal), [loadSubscription]),
  );
  const reissue = useSubmission();
  const [confirming, setConfirming] = useState(false);
  const [newSubscription, setNewSubscription] = useState<CalendarSubscription | null>(null);
  const subscription = newSubscription ?? (state.status === 'ready' ? state.data : null);
  const busy = opening || reissue.pending;

  function confirmReissue() {
    if (!reissueSubscription || !subscription || busy) return;
    setError('');
    void reissue.run(
      async (signal) => {
        try {
          return await reissueSubscription(signal);
        } catch (cause) {
          if (!signal.aborted) {
            setNewSubscription(null);
            setConfirming(false);
            setError('재발급 결과를 확인하지 못했어요. 현재 구독 주소를 다시 불러옵니다.');
            retry();
          }
          throw cause;
        }
      },
      (value) => {
        setNewSubscription(value);
        setConfirming(false);
      },
    );
  }

  function open(provider: '구글' | '애플') {
    if (!subscription || busy || confirming) return;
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
      dismissDisabled={busy}
      onDismiss={() => sheet.close(onClose)}
      style={[
        s.sheet,
        reissueSubscription && s.teacherSheet,
        { paddingBottom: Math.max(24, insets.bottom) },
      ]}
    >
      <View style={s.handle} />
      <ScrollView contentContainerStyle={s.content}>
        <Text role="heading" style={s.title}>
          내 캘린더에 추가
        </Text>
        <Text style={s.description}>
          {'수담의 수업, 휴강, 보강 일정을 구독해요.\n바뀌면 자동으로 따라갑니다.'}
        </Text>
        <View style={s.buttons}>
          <View style={s.button}>
            <ActionButton
              label="구글 캘린더"
              variant="secondary"
              disabled={!subscription || busy || confirming}
              onPress={() => open('구글')}
            />
          </View>
          <View style={s.button}>
            <ActionButton
              label="애플 캘린더"
              disabled={!subscription || busy || confirming}
              onPress={() => open('애플')}
            />
          </View>
        </View>
        {reissueSubscription &&
          (confirming ? (
            <View style={s.confirmation}>
              <Text style={s.description}>
                재발급하면 기존 구독 주소를 사용할 수 없어요. 캘린더에서 기존 구독을 삭제하고 새
                주소로 다시 추가해 주세요.
              </Text>
              <ActionButton
                label="구독 주소 재발급 확인"
                fullWidth
                variant="danger"
                loading={reissue.pending}
                onPress={confirmReissue}
              />
              <ActionButton
                label="취소"
                fullWidth
                variant="text"
                disabled={busy}
                onPress={() => setConfirming(false)}
              />
            </View>
          ) : (
            <ActionButton
              label="구독 주소 재발급"
              fullWidth
              variant="text"
              disabled={!subscription || busy}
              onPress={() => setConfirming(true)}
            />
          ))}
        {newSubscription && !confirming && (
          <Text role="status" style={s.description}>
            구독 주소를 재발급했어요. 새 주소로 캘린더를 다시 추가해 주세요.
          </Text>
        )}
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
      </ScrollView>
    </BottomSheet>
  );
}
const s = StyleSheet.create({
  sheet: {
    width: '100%',
    maxWidth: 390,
    height: 250,
    maxHeight: '95%',
    backgroundColor: '#FBFBFF',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  teacherSheet: { height: 460 },
  confirmation: { gap: 8 },
  handle: {
    width: 56,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E8EBF3',
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 24,
  },
  content: { paddingHorizontal: 24, gap: 12 },
  title: { fontSize: 20, lineHeight: 28, fontWeight: '700', color: '#2D303D' },
  description: { fontSize: 14, lineHeight: 20, color: '#8B8F99' },
  buttons: { flexDirection: 'row', gap: 6, marginTop: 20, paddingHorizontal: 4 },
  button: { flex: 1 },
  error: { fontSize: 13, lineHeight: 19, color: '#C43434' },
});

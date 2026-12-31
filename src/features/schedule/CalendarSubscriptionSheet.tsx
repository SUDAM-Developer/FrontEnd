import { copyText } from '@/utils/copyText';
import { useCallback, useRef, useState } from 'react';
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
}: {
  onClose: () => void;
  onOpened: (provider: string) => void;
  loadSubscription?: typeof getCalendarSubscription;
}) {
  const sheet = useBottomSheet();
  const insets = useSafeAreaInsets();
  const [error, setError] = useState('');
  const [opening, setOpening] = useState(false);
  const [appleOpened, setAppleOpened] = useState(false);
  const [copied, setCopied] = useState(false);
  const openingLock = useRef(false);
  const { state, retry } = useApiResource(
    useCallback((signal: AbortSignal) => loadSubscription(signal), [loadSubscription]),
  );
  const subscription = state.status === 'ready' ? state.data : null;

  function open(provider: '구글' | '애플') {
    if (!subscription || openingLock.current) return;
    openingLock.current = true;
    setOpening(true);
    const url = provider === '구글' ? subscription.googleUrl : subscription.webcalUrl;
    setError('');
    if (Platform.OS === 'web') {
      try {
        if (provider === '구글') {
          // 조회를 마친 뒤 사용자 클릭 안에서 직접 열어 팝업 차단을 피합니다.
          const tab = window.open(url, '_blank');
          if (!tab) {
            openingLock.current = false;
            setOpening(false);
            setError('새 창이 차단됐어요. 팝업을 허용하고 다시 눌러 주세요.');
            return;
          }
          tab.opener = null;
        } else {
          window.location.assign(url);
          setAppleOpened(true);
          openingLock.current = false;
          setOpening(false);
          return;
        }
        sheet.close(() => onOpened(provider));
      } catch {
        openingLock.current = false;
        setOpening(false);
        setError('캘린더 링크를 열지 못했어요. 다시 시도해 주세요.');
      }
    } else {
      setOpening(true);
      void Linking.openURL(url)
        .then(() => {
          if (provider === '애플') {
            setAppleOpened(true);
            openingLock.current = false;
            setOpening(false);
          } else sheet.close(() => onOpened(provider));
        })
        .catch(() => {
          openingLock.current = false;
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
            {'수담의 수업, 휴강, 보강 일정을 구독해요.\n바뀌면 자동으로 따라가요.'}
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
          {subscription && (
            <View style={s.fallback}>
              <Text style={s.description}>
                {appleOpened ? '캘린더 앱에서 구독을 완료해 주세요. ' : ''}
                애플 캘린더에서 실패하면 아래 HTTPS 주소를 복사해 수동으로 구독해 주세요.
              </Text>
              <Text selectable style={s.feedUrl}>
                {subscription.feedUrl}
              </Text>
              <ActionButton
                label={copied ? '구독 주소를 복사했어요' : 'HTTPS 구독 주소 복사'}
                variant="secondary"
                onPress={() => {
                  setError('');
                  void copyText(subscription.feedUrl)
                    .then(() => setCopied(true))
                    .catch(() => {
                      setCopied(false);
                      setError('복사하지 못했어요. 위 주소를 길게 눌러 복사해 주세요.');
                    });
                }}
              />
              <Text style={s.description}>
                아이폰: 캘린더 앱 → 캘린더 → 캘린더 추가 → 구독 캘린더 추가에서 붙여넣으세요.
                카카오톡 안에서는 Safari로 페이지를 열어 다시 시도해 주세요.
              </Text>
              <Text style={s.description}>구독 주소를 다른 사람에게 공유하지 마세요.</Text>
            </View>
          )}
          <View style={s.status}>
            {state.status === 'loading' && (
              <Text role="status" style={s.description}>
                구독 링크를 준비하고 있어요.
              </Text>
            )}
            {(Boolean(error) || state.status === 'error') && (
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
    maxWidth: 440,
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
  fallback: { gap: gap[8], paddingVertical: padding[12] },
  feedUrl: { ...typography.body[5].medium, color: semantic.text.default.neutral },
  status: { minHeight: 24, gap: gap[8] },
  error: { fontSize: 13, lineHeight: 19, color: '#C43434', textAlign: 'center' },
});

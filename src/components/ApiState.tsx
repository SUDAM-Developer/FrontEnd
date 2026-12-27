import { router, usePathname } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { ActionButton } from './ActionButton';
import { DelayedSpinner } from './Loading';
import { AppGraphic } from './AppGraphic';
import { semantic } from '@/styles/colors';
import { typography } from '@/styles/typography';
type Props = { message?: string; onRetry?: () => void; onBack?: () => void };

export function ApiState({ message, onRetry, onBack }: Props) {
  const pathname = usePathname();
  // 따로 정한 이동이 없어도, 오류 화면에서는 돌아갈 곳이 있으면 뒤로 가기를 둡니다.
  // 홈은 첫 화면이라, 돌아가면 로그인 같은 지난 화면이 나올 수 있습니다.
  const canReturn = message && pathname !== '/home' && router.canGoBack();
  const back = onBack ?? (canReturn ? () => router.back() : undefined);
  return (
    <View style={s.container}>
      {message ? (
        <>
          <AppGraphic name="nothingFound" size={100} style={s.graphic} />
          <Text role="alert" style={s.message}>
            {message}
          </Text>
        </>
      ) : (
        <DelayedSpinner />
      )}
      {message && onRetry && <ActionButton label="다시 시도" onPress={onRetry} />}
      {back && <ActionButton label="뒤로 가기" variant="secondary" onPress={back} />}
      {/* 로그인이 만료되면 AuthenticationRedirector가 로그인 화면으로 보냅니다. */}
      {message && pathname !== '/home' && (
        <ActionButton label="홈으로" variant="secondary" onPress={() => router.replace('/home')} />
      )}
    </View>
  );
}
const s = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    padding: 24,
    gap: 16,
    justifyContent: 'center',
    backgroundColor: semantic.surface.input,
  },
  graphic: { alignSelf: 'center' },
  message: {
    ...typography.body[4].medium,
    color: semantic.text.default.neutral,
    textAlign: 'center',
  },
});

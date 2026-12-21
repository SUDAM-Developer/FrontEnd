import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { ActionButton } from './ActionButton';
import { Spinner } from './Loading';
type Props = { message?: string; onRetry?: () => void; onBack?: () => void };

/** 금방 끝나는 조회에는 아무것도 보이지 않아, 로딩 표시가 번쩍이지 않게 합니다. */
const SPINNER_DELAY_MS = 300;
function DelayedSpinner() {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setShown(true), SPINNER_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);
  return shown ? <Spinner /> : null;
}

export function ApiState({ message, onRetry, onBack }: Props) {
  return (
    <View style={s.container}>
      {message ? (
        <Text role="alert">{message}</Text>
      ) : (
        <View style={s.loading}>
          <DelayedSpinner />
        </View>
      )}
      {onRetry && <ActionButton label="다시 시도" onPress={onRetry} />}
      {onBack && <ActionButton label="뒤로 가기" variant="secondary" onPress={onBack} />}
      {message && (
        <ActionButton
          label="로그인 화면으로"
          variant="secondary"
          onPress={() => router.replace('/login')}
        />
      )}
    </View>
  );
}
const s = StyleSheet.create({
  loading: { alignItems: 'center' },
  container: { flex: 1, padding: 24, gap: 16, justifyContent: 'center', backgroundColor: '#fff' },
});

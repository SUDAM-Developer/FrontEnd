import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { ActionButton } from './ActionButton';
import { DelayedSpinner } from './Loading';
type Props = { message?: string; onRetry?: () => void; onBack?: () => void };

export function ApiState({ message, onRetry, onBack }: Props) {
  return (
    <View style={s.container}>
      {message ? <Text role="alert">{message}</Text> : <DelayedSpinner />}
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
  container: { flex: 1, padding: 24, gap: 16, justifyContent: 'center', backgroundColor: '#fff' },
});

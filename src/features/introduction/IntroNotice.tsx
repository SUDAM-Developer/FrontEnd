import { ScrollView, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActionButton } from '@/components/ActionButton';
import { publicStyles as s } from '@/features/parent-links/PublicSections';
export function IntroNotice({
  message,
  onRetry,
  retryLabel = '상태 새로고침',
  busy = false,
  onInput,
  onHome,
}: {
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  busy?: boolean;
  onInput?: () => void;
  onHome: () => void;
}) {
  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.content}>
        <Text role="heading" style={s.title}>
          소개서
        </Text>
        <Text role="status" style={s.text}>
          {message}
        </Text>
        {onRetry && <ActionButton label={retryLabel} disabled={busy} onPress={onRetry} />}
        {onInput && <ActionButton label="입력 정보 수정" variant="secondary" onPress={onInput} />}
        <ActionButton label="홈으로" variant="secondary" onPress={onHome} />
      </ScrollView>
    </SafeAreaView>
  );
}

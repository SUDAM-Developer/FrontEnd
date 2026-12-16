import { ScrollView, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActionButton } from '@/components/ActionButton';
import { publicStyles as s } from '@/features/parent-links/PublicSections';
export function IntroNotice({
  message,
  onRetry,
  onInput,
  onHome,
  onGenerate,
  generateLabel = '무료 진단 받기',
}: {
  message: string;
  onRetry?: () => void;
  onInput?: () => void;
  onHome: () => void;
  onGenerate?: () => void;
  generateLabel?: string;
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
        {onGenerate && <ActionButton label={generateLabel} onPress={onGenerate} />}
        {onRetry && <ActionButton label="상태 새로고침" onPress={onRetry} />}
        {onInput && <ActionButton label="입력 정보 수정" variant="secondary" onPress={onInput} />}
        <ActionButton label="홈으로" variant="secondary" onPress={onHome} />
      </ScrollView>
    </SafeAreaView>
  );
}

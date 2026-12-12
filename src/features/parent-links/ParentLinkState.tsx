import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActionButton } from '@/components/ActionButton';
import { AppGraphic } from '@/components/AppGraphic';
import { s } from './styles';
export function ParentLinkState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <SafeAreaView style={s.safe}>
      <View
        style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 }}
      >
        <AppGraphic name="nothingFound" />
        <Text role="alert" style={s.terminalDescription}>
          {message}
        </Text>
        {onRetry && <ActionButton label="다시 시도" onPress={onRetry} />}
      </View>
    </SafeAreaView>
  );
}

import { useLocalSearchParams, useRouter } from 'expo-router';
import { loadSentRecords } from '@/features/settings/apiData';
import { SentRecordsScreen } from '@/features/settings/SentRecordsScreen';
import { useApiResource } from '@/hooks/useApiResource';

export default function Screen() {
  const router = useRouter();
  const { status } = useLocalSearchParams<{ status?: string }>();
  const { state, retry } = useApiResource(loadSentRecords, { keepData: true });
  return (
    <SentRecordsScreen
      initialStatus={status === 'unsent' ? 'unsent' : 'sent'}
      records={state}
      onBack={() => {
        if (router.canGoBack()) router.back();
        else router.replace('/settings');
      }}
      onRetry={retry}
    />
  );
}

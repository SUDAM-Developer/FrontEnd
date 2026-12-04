import { useRouter } from 'expo-router';
import { loadSentRecords } from '@/features/settings/apiData';
import { SentRecordsScreen } from '@/features/settings/SentRecordsScreen';
import { useApiResource } from '@/hooks/useApiResource';

export default function Screen() {
  const router = useRouter();
  const { state, retry } = useApiResource(loadSentRecords);
  return (
    <SentRecordsScreen
      records={state}
      reportsOnly
      onBack={() => {
        if (router.canGoBack()) router.back();
        else router.replace('/settings');
      }}
      onRetry={retry}
    />
  );
}

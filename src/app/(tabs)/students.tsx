import { useKakaoShare } from '@/features/sharing/useKakaoShare';
import { Tabs } from 'expo-router';
import { StudentsScreen } from '@/features/students/StudentsScreen';
import { loadStudents } from '@/features/students/apiData';
import { useApiResource } from '@/hooks/useApiResource';

export default function Screen() {
  const sharing = useKakaoShare();
  const { state, retry } = useApiResource(loadStudents);
  return (
    <>
      <Tabs.Screen options={{ headerShown: false }} />
      <StudentsScreen
        state={state}
        onRetry={retry}
        onInvite={(id) =>
          void sharing.share({ kind: 'INVITE_RESEND', tutoringId: Number(id) }).catch(() => {})
        }
      />
      {sharing.dialog}
    </>
  );
}

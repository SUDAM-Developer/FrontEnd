import { useKakaoShare } from '@/features/sharing/useKakaoShare';
import { Tabs, useRouter } from 'expo-router';
import { StudentsScreen } from '@/features/students/StudentsScreen';
import { loadStudents } from '@/features/students/apiData';
import { useApiResource } from '@/hooks/useApiResource';

export default function Screen() {
  const sharing = useKakaoShare();
  const router = useRouter();
  const { state, retry } = useApiResource(loadStudents);
  return (
    <>
      <Tabs.Screen options={{ headerShown: false }} />
      <StudentsScreen
        state={state}
        onRetry={retry}
        onContinueDraft={(id) => router.push(`/tutoring/resume/${id}`)}
        onOpenStudent={(id) => router.push(`/student/${id}`)}
        onInvite={(id) =>
          void sharing.share({ kind: 'INVITE_RESEND', tutoringId: Number(id) }).catch(() => {})
        }
      />
      {sharing.dialog}
    </>
  );
}

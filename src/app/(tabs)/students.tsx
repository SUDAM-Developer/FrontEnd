import { Tabs, useRouter } from 'expo-router';
import { deleteTutoringDraft } from '@/apis/tutoringDrafts';
import { StudentsScreen } from '@/features/students/StudentsScreen';
import { loadStudents } from '@/features/students/apiData';
import { useApiResource } from '@/hooks/useApiResource';

export default function Screen() {
  const router = useRouter();
  const { state, retry } = useApiResource(loadStudents);
  return (
    <>
      <Tabs.Screen options={{ headerShown: false }} />
      <StudentsScreen
        state={state}
        onRetry={retry}
        onDeleteDraft={async (id) => {
          await deleteTutoringDraft(id);
          retry();
        }}
        onContinueDraft={(id) => router.push(`/tutoring/resume/${id}`)}
        onOpenStudent={(id) => router.push(`/student/${id}`)}
      />
    </>
  );
}

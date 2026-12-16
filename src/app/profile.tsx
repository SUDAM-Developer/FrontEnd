import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import ProfileScreen from '@/features/profile/ProfileScreen';
import { ApiState } from '@/components/ApiState';
import { useApiResource } from '@/hooks/useApiResource';
import { getMe } from '@/apis/auth';
import { getSettings, saveProfile } from '@/apis/users';

export default function Screen() {
  const { from } = useLocalSearchParams<{ from?: string }>();
  const { state, retry } = useApiResource(getMe);
  if (state.status !== 'ready')
    return (
      <ApiState
        message={state.status === 'error' ? state.message : undefined}
        onRetry={state.status === 'error' ? retry : undefined}
      />
    );
  if (state.data.status === 'TERMS_REQUIRED') return <Redirect href="/terms" />;
  if (state.data.status === 'ACTIVE') {
    // 가입 중 수업 단계 선택에서 돌아온 경우에는 방금 입력한 프로필을 고칩니다.
    if (from === 'lesson-step') return <SignupProfileEdit />;
    // 이미 가입한 사용자의 수정은 설정의 내 정보 관리에서 합니다.
    return <Redirect href="/settings/profile" />;
  }
  return <ProfileScreen onSave={(value, signal) => saveProfile(value, false, signal)} />;
}

function SignupProfileEdit() {
  const router = useRouter();
  const { state, retry } = useApiResource(getSettings);
  const back = () => router.replace('/lesson-step');
  if (state.status !== 'ready')
    return (
      <ApiState
        message={state.status === 'error' ? state.message : undefined}
        onRetry={state.status === 'error' ? retry : undefined}
        onBack={back}
      />
    );
  const { name, subjects } = state.data.profile;
  return (
    <ProfileScreen
      initialProfile={{ name, subjects: subjects.map((subject) => subject.name) }}
      onBack={back}
      onSave={(value, signal) => saveProfile(value, true, signal)}
    />
  );
}

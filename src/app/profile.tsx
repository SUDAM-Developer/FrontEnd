import { Redirect } from 'expo-router';
import ProfileScreen from '@/features/profile/ProfileScreen';
import { ApiState } from '@/components/ApiState';
import { useApiResource } from '@/hooks/useApiResource';
import { getMe } from '@/apis/auth';
import { saveProfile } from '@/apis/users';
export default function Screen() {
  const { state, retry } = useApiResource(getMe);
  if (state.status !== 'ready')
    return (
      <ApiState
        message={state.status === 'error' ? state.message : undefined}
        onRetry={state.status === 'error' ? retry : undefined}
      />
    );
  if (state.data.status === 'TERMS_REQUIRED') return <Redirect href="/terms" />;
  // 이미 가입한 사용자의 수정은 설정의 내 정보 관리에서 합니다.
  if (state.data.status === 'ACTIVE') return <Redirect href="/settings/profile" />;
  return <ProfileScreen onSave={(value, signal) => saveProfile(value, false, signal)} />;
}

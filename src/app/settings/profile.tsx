import { useRouter } from 'expo-router';
import { getSettings, saveProfile } from '@/apis/users';
import { ApiState } from '@/components/ApiState';
import { ProfileEditScreen } from '@/features/settings/ProfileEditScreen';
import { setSettingsNotice } from '@/features/settings/settingsNotice';
import { useApiResource } from '@/hooks/useApiResource';

export default function Screen() {
  const router = useRouter();
  const { state, retry } = useApiResource(getSettings, { keepData: true });
  if (state.status !== 'ready')
    return (
      <ApiState
        message={state.status === 'error' ? state.message : undefined}
        onRetry={state.status === 'error' ? retry : undefined}
      />
    );

  function back() {
    if (router.canGoBack()) router.back();
    else router.replace('/settings');
  }

  const { name, subjects } = state.data.profile;
  return (
    <ProfileEditScreen
      initialProfile={{ name, subjects: subjects.map((subject) => subject.name) }}
      onBack={back}
      onSave={(profile, signal) => saveProfile(profile, true, signal)}
      onSaved={() => {
        setSettingsNotice('profileSaved');
        back();
      }}
    />
  );
}

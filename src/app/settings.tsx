import { useEffect, useMemo } from 'react';
import { useRouter } from 'expo-router';
import { logout } from '@/apis/auth';
import { deleteAccount, getSettings } from '@/apis/users';
import { ApiState } from '@/components/ApiState';
import { useOnboarding } from '@/features/onboarding/OnboardingProvider';
import { setLoginNotice } from '@/features/auth/loginNotice';
import { SettingsScreen } from '@/features/settings/SettingsScreen';
import { loadPendingPayments, toSettingsView } from '@/features/settings/apiData';
import { useApiResource } from '@/hooks/useApiResource';

export default function Screen() {
  const router = useRouter();
  const { state, retry } = useApiResource(getSettings);
  const { state: pendingPayments } = useApiResource(loadPendingPayments);
  const { setAgreed, setName, setSelected, setProfile, setEditing } = useOnboarding();
  const response = state.status === 'ready' ? state.data : null;
  const data = useMemo(() => response && toSettingsView(response), [response]);

  useEffect(() => {
    if (data) setProfile({ name: data.name, subjects: data.subjects });
  }, [data, setProfile]);

  if (!data)
    return (
      <ApiState
        message={state.status === 'error' ? state.message : undefined}
        onRetry={state.status === 'error' ? retry : undefined}
      />
    );

  async function leave(request: () => Promise<void>) {
    await request();
    setName('');
    setSelected([]);
    setProfile({ name: '', subjects: [] });
    setAgreed([false, false, false]);
    if (router.canDismiss()) router.dismissAll();
    router.replace('/');
  }

  return (
    <SettingsScreen
      data={data}
      pendingPayments={pendingPayments}
      onBack={() => {
        if (router.canGoBack()) router.back();
        else router.replace('/home');
      }}
      onEditProfile={() => {
        setName(data.name);
        setSelected(data.subjects);
        setEditing(true);
        router.push('/profile');
      }}
      onLogout={() => leave(logout)}
      onDelete={() =>
        leave(async () => {
          await deleteAccount();
          setLoginNotice('withdrawn');
        })
      }
    />
  );
}

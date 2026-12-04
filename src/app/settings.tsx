import { useCallback, useEffect, useMemo, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { logout } from '@/apis/auth';
import { deleteAccount, getSettings } from '@/apis/users';
import { ApiState } from '@/components/ApiState';
import { useOnboarding } from '@/features/onboarding/OnboardingProvider';
import { setLoginNotice } from '@/features/auth/loginNotice';
import { SettingsScreen } from '@/features/settings/SettingsScreen';
import { loadPendingPayments, toSettingsView } from '@/features/settings/apiData';
import { takeSettingsNotice } from '@/features/settings/settingsNotice';
import { useApiResource } from '@/hooks/useApiResource';

export default function Screen() {
  const router = useRouter();
  const { state, retry } = useApiResource(getSettings);
  const { state: pendingPayments } = useApiResource(loadPendingPayments);
  const { setAgreed, setName, setSelected, setProfile } = useOnboarding();
  const [toast, setToast] = useState<string | null>(null);
  const hideToast = useCallback(() => setToast(null), []);
  const response = state.status === 'ready' ? state.data : null;
  const data = useMemo(() => response && toSettingsView(response), [response]);

  useFocusEffect(
    useCallback(() => {
      const notice = takeSettingsNotice();
      if (notice) setToast(notice);
    }, []),
  );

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
      onEditProfile={() => router.push('/settings/profile')}
      toast={toast}
      onToastHide={hideToast}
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

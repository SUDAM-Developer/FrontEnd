import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { logout } from '@/apis/auth';
import { reissueCalendarSubscription } from '@/apis/calendarSubscription';
import { extendCurriculumPass } from '@/apis/curriculum';
import type { CurriculumPass } from '@/features/curriculum/model';
import { deleteAccount, getSettings } from '@/apis/users';
import type { ApiSettingsResponse } from '@/apis/models';
import { ApiState } from '@/components/ApiState';
import { useOnboarding } from '@/features/onboarding/OnboardingProvider';
import { setLoginNotice } from '@/features/auth/loginNotice';
import { SettingsScreen } from '@/features/settings/SettingsScreen';
import {
  extendablePass,
  loadDepositLabel,
  loadWithdrawalCheck,
  loadSentRecords,
  toSettingsView,
} from '@/features/settings/apiData';
import { takeSettingsNotice } from '@/features/settings/settingsNotice';
import {
  disableTeacherPush,
  enableTeacherPush,
  isTeacherPushEnabled,
  subscribeTeacherPushState,
} from '@/features/home/teacherPush';
import { apiMessage, useApiResource } from '@/hooks/useApiResource';

export default function Screen() {
  const router = useRouter();
  const pushEnabled = useSyncExternalStore(
    subscribeTeacherPushState,
    isTeacherPushEnabled,
    () => false,
  );
  const { state, retry } = useApiResource(getSettings, { keepData: true });
  const { state: withdrawalCheck } = useApiResource(loadWithdrawalCheck, { keepData: true });
  const { state: sentRecords } = useApiResource(loadSentRecords, { keepData: true });
  const { state: deposits } = useApiResource(loadDepositLabel, { keepData: true });
  // 연장 응답을 바로 반영해 화면 전체를 다시 불러오지 않습니다.
  const [extended, setExtended] = useState<{
    source: ApiSettingsResponse;
    pass: CurriculumPass;
  } | null>(null);
  const { setAgreed, setName, setSelected, setProfile } = useOnboarding();
  const [toast, setToast] = useState<string | null>(null);
  const hideToast = useCallback(() => setToast(null), []);
  const response = state.status === 'ready' ? state.data : null;
  const curriculumPass = useMemo(
    () =>
      response && {
        ...response.curriculumPass,
        items: response.curriculumPass.items?.map((item) =>
          extended?.source === response && item.passId === extended.pass.passId
            ? extended.pass
            : item,
        ),
      },
    [response, extended],
  );
  const data = useMemo(
    () => response && curriculumPass && toSettingsView({ ...response, curriculumPass }),
    [response, curriculumPass],
  );
  // 불러오기 전이나 조회에 실패하면 '-'로 표시합니다.
  const depositLabel = deposits.status === 'ready' ? deposits.data : undefined;
  // 설정 응답의 sentCount는 아직 항상 0이라 발송 기록에서 직접 셉니다.
  const sentCount =
    sentRecords.status === 'ready'
      ? sentRecords.data.filter(({ status }) => status === 'sent' || status === 'viewed').length
      : undefined;

  useFocusEffect(
    useCallback(() => {
      const notice = takeSettingsNotice();
      if (notice) setToast(notice);
    }, []),
  );

  useEffect(() => {
    if (data) setProfile({ name: data.name, subjects: data.subjects });
  }, [data, setProfile]);

  function changePush(enabled: boolean) {
    void (enabled ? enableTeacherPush() : disableTeacherPush())
      .then(() => setToast(enabled ? '이 기기의 알림을 켰어요.' : '이 기기의 알림을 껐어요.'))
      .catch((error: unknown) => setToast(apiMessage(error)));
  }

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

  async function extend() {
    const target = curriculumPass && extendablePass(curriculumPass);
    if (!target) return;
    const result = await extendCurriculumPass(String(target.passId), new AbortController().signal);
    if (response) setExtended({ source: response, pass: result });
    const [, month, day] = result.expiresAt.slice(0, 10).split('-').map(Number);
    setToast(`${month}월 ${day}일까지 연장했어요 · 연장은 한 번만 돼요`);
  }

  return (
    <SettingsScreen
      data={{ ...data, sentCount, depositLabel, pushEnabled }}
      onAllowNotification={() => changePush(true)}
      onTurnOffNotification={() => changePush(false)}
      withdrawalCheck={withdrawalCheck}
      onBack={() => {
        if (router.canGoBack()) router.back();
        else router.replace('/home');
      }}
      onEditProfile={() => router.push('/settings/profile')}
      onOpenSentRecords={() => router.push('/settings/sent-records')}
      onOpenPaymentHistory={() => router.push('/payment/history')}
      onOpenIntroduction={() => router.push('/introduction?from=settings')}
      onExtendCurriculum={extend}
      onReissueCalendar={async () => {
        await reissueCalendarSubscription();
        setToast('새 구독 주소를 만들었어요 · 캘린더에 다시 추가해 주세요');
      }}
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

import { useCallback, useState } from 'react';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { CAN_PREVIEW } from '@/config/review';
import { setLoginNotice } from '@/features/auth/loginNotice';
import { usePushBanner } from '@/features/notifications/PushBannerProvider';
import { ProfileEditScreen } from './ProfileEditScreen';
import { settingsNotices } from './settingsNotice';
import { SettingsScreen } from './SettingsScreen';
import type { PendingPayment, SettingsView } from './types';

const sample: SettingsView = {
  name: '한서윤',
  subjects: ['영어'],
  introduction: 'open',
  curriculum: { label: '~ 10월 10일', active: true },
  canExtendCurriculum: true,
  subscriptionLabel: '학생 1명 무료',
  depositLabel: '소개서 전문 + 커리큘럼 승인',
  pushEnabled: false,
  sentCount: 12,
};

const states: Record<string, SettingsView> = {
  off: sample,
  'no-extension': { ...sample, canExtendCurriculum: false },
  on: { ...sample, pushEnabled: true },
  pending: { ...sample, introduction: 'pending' },
  diagnosed: { ...sample, introduction: 'diagnosed' },
  /** 현재 서버가 내려주는 기본값과 같은 상태 */
  empty: {
    name: '한서윤',
    subjects: ['영어'],
    introduction: 'none',
    curriculum: { label: '없음', active: false },
    depositLabel: '없음',
    subscriptionLabel: '학생 1명 무료',
    pushEnabled: false,
    sentCount: 0,
  },
};

const pendingSamples: Record<string, PendingPayment[]> = {
  off: [{ studentName: '윤서아', amount: 360000 }],
  on: [
    { studentName: '윤서아', amount: 360000 },
    { studentName: '김민준', amount: 240000 },
  ],
  empty: [],
};

/** 시안 확인용. 로그아웃·탈퇴·알림 권한을 실제로 처리하지 않습니다. */
export function SettingsPreview() {
  const router = useRouter();
  const { show, dismiss } = usePushBanner();
  const {
    state = 'off',
    withdraw,
    save,
  } = useLocalSearchParams<{ state?: string; withdraw?: string; save?: string }>();
  const data = states[state] ?? states.off;
  const [profile, setProfile] = useState({ name: data.name, subjects: data.subjects });
  const [editing, setEditing] = useState(state === 'edit');
  const [pushEnabled, setPushEnabled] = useState(data.pushEnabled);
  const [toast, setToast] = useState<string | null>(null);
  const hideToast = useCallback(() => setToast(null), []);
  if (!CAN_PREVIEW) return <Redirect href="/home" />;
  if (editing)
    return (
      <ProfileEditScreen
        initialProfile={profile}
        onBack={() => setEditing(false)}
        onSave={async () => {
          await new Promise((resolve) => setTimeout(resolve, 650));
          if (save === 'error') throw new Error('Preview save failure');
        }}
        onSaved={(value) => {
          setProfile(value);
          setEditing(false);
          setToast(settingsNotices.profileSaved);
        }}
      />
    );
  return (
    <SettingsScreen
      data={{ ...data, ...profile, pushEnabled }}
      withdrawalCheck={{
        status: 'ready',
        data: {
          pendingCount: (pendingSamples[state] ?? pendingSamples.off).length,
          payments: pendingSamples[state] ?? pendingSamples.off,
          hasPendingPayment: false,
          hasActiveSubscription: false,
          hasAvailablePass: false,
        },
      }}
      onBack={() => {
        if (router.canGoBack()) router.back();
      }}
      onEditProfile={() => setEditing(true)}
      onOpenSentRecords={() => router.push('/dev/sent-records')}
      onOpenIntroduction={() => router.push('/dev/introduction-draft')}
      onExtendCurriculum={async () => setToast('11월 10일까지 연장했어요 · 연장은 한 번만 돼요')}
      onLogout={async () => {}}
      onReissueCalendar={async () => setToast('미리보기 · 구독 주소는 바뀌지 않았어요')}
      onDelete={async () => {
        await new Promise((resolve) => setTimeout(resolve, 650));
        if (withdraw === 'error') throw new Error('Preview withdrawal failure');
        setLoginNotice('withdrawn');
        router.replace('/dev/login');
      }}
      onAllowNotification={() => {
        setPushEnabled(true);
        setToast(null);
        show({
          id: 'notification-enabled',
          title: '알림을 켰어요',
          message: '수업이 끝나는 시각에 기록 알림이 와요',
        });
      }}
      onTurnOffNotification={() => {
        dismiss('notification-enabled');
        setPushEnabled(false);
        setToast('알림을 껐어요');
      }}
      toast={toast}
      onToastHide={hideToast}
    />
  );
}

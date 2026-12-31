import { useCallback, useState } from 'react';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import { CAN_PREVIEW } from '@/config/review';
import { CalendarSubscriptionSheet } from '@/features/schedule/CalendarSubscriptionSheet';
import { ActionButton } from '@/components/ActionButton';

/** 실제 수업·구독 토큰을 사용하지 않는 로컬 시트 검증입니다. */
export default function Preview() {
  const { state } = useLocalSearchParams<{ state?: string }>();
  const router = useRouter();
  const [open, setOpen] = useState(true);
  const load = useCallback(async () => {
    if (state === 'error') throw new Error('구독 주소를 불러오지 못했어요.');
    return {
      feedUrl: 'https://example.com/cal/preview-only.ics',
      webcalUrl: 'webcal://example.com/cal/preview-only.ics',
      googleUrl: 'https://calendar.google.com/calendar/r?cid=preview-only',
      issuedAt: '2026-12-31T00:00:00',
    };
  }, [state]);
  if (!CAN_PREVIEW) return <Redirect href="/home" />;
  return (
    <View style={{ flex: 1, padding: 24, gap: 16 }}>
      <Text>캘린더 구독 안내 미리보기 · 실제 구독에 사용할 수 없는 예시 주소입니다.</Text>
      <ActionButton label="캘린더 안내 열기" onPress={() => setOpen(true)} />
      <ActionButton label="일정 미리보기로" onPress={() => router.replace('/dev/schedule')} />
      {open && (
        <CalendarSubscriptionSheet
          loadSubscription={load}
          onClose={() => setOpen(false)}
          onOpened={() => setOpen(false)}
        />
      )}
    </View>
  );
}

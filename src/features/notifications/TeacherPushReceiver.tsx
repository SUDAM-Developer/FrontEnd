import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import type { Href } from 'expo-router';
import { subscribeTeacherPush } from '@/features/home/teacherPush';
import { usePushBanner } from './PushBannerProvider';

export function TeacherPushReceiver() {
  const router = useRouter();
  const { show } = usePushBanner();
  useEffect(
    () =>
      subscribeTeacherPush((message) => {
        show({
          id: message.id,
          title: message.title,
          message: message.body,
          onPress: () => router.push(message.url as Href),
        });
      }),
    [router, show],
  );
  return null;
}

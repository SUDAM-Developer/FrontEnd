import '@/styles/webInputStyles';
import { ScreenFade } from '@/components/ScreenFade';
import { AuthenticationRedirector } from '@/features/auth/AuthenticationRedirector';
import { ShareToast } from '@/features/sharing/ShareToast';
import { TutoringDraftProvider } from '@/features/tutoring/TutoringDraftProvider';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { OnboardingProvider } from '@/features/onboarding/OnboardingProvider';
import { PushBannerProvider } from '@/features/notifications/PushBannerProvider';
import { TeacherPushReceiver } from '@/features/notifications/TeacherPushReceiver';
import { useAppFonts } from '@/styles/fonts';
export default function RootLayout() {
  const fontsReady = useAppFonts();
  // 폰트가 바뀌며 글자가 깜빡이지 않도록 불러온 뒤에 화면을 그립니다.
  if (!fontsReady) return null;
  return (
    <SafeAreaProvider>
      <OnboardingProvider>
        <AuthenticationRedirector />
        <TutoringDraftProvider>
          <PushBannerProvider>
            <TeacherPushReceiver />
            <StatusBar style="dark" />
            <Stack
              screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#fff' } }}
              screenLayout={({ navigation, children }) => (
                <ScreenFade navigation={navigation}>{children}</ScreenFade>
              )}
            />
          </PushBannerProvider>
          <ShareToast />
        </TutoringDraftProvider>
      </OnboardingProvider>
    </SafeAreaProvider>
  );
}

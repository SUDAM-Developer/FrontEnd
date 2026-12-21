import { useEffect, useRef, useState } from 'react';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import { CAN_PREVIEW } from '@/config/review';
import { IntroductionDiagnosisScreen } from './IntroductionDiagnosisScreen';
import { diagnosisPreviewData } from './previewData';
import type { DiagnosisResource } from './types';
export function IntroductionPreview() {
  const params = useLocalSearchParams<{ state?: string; payment?: string }>();
  return (
    <PreviewContent
      key={`${params.state ?? 'ready'}-${params.payment ?? 'unpaid'}`}
      state={params.state}
      payment={params.payment}
    />
  );
}
function PreviewContent({ state, payment }: { state?: string; payment?: string }) {
  const router = useRouter();
  const [resource, setResource] = useState<DiagnosisResource>(() =>
    state === 'error'
      ? { status: 'error' }
      : state === 'loading' || state === 'slow'
        ? { status: 'loading' }
        : { status: 'ready', data: diagnosisPreviewData },
  );
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = payment === 'pending';
  useEffect(() => {
    if (state === 'slow')
      timer.current = setTimeout(
        () => setResource({ status: 'ready', data: diagnosisPreviewData }),
        1200,
      );
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [state]);
  if (!CAN_PREVIEW) return <Redirect href="/home" />;
  function home() {
    router.replace({
      pathname: '/dev/preparation-home',
      params: { state: pending ? 'pending' : 'saved' },
    });
  }
  function retry() {
    setResource({ status: 'loading' });
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(
      () => setResource({ status: 'ready', data: diagnosisPreviewData }),
      900,
    );
  }
  return (
    <View style={{ flex: 1, alignItems: 'center', backgroundColor: '#F3F4F7' }}>
      <View style={{ flex: 1, width: '100%', maxWidth: 390 }}>
        <Text
          style={{
            fontSize: 10,
            lineHeight: 18,
            textAlign: 'center',
            backgroundColor: '#FFF8E9',
            color: '#575A67',
          }}
        >
          소개서 진단 미리보기 · 실제 진단·결제·저장이 아닙니다
        </Text>
        <IntroductionDiagnosisScreen
          resource={resource}
          paymentStatus={pending ? 'pending' : 'unpaid'}
          onBack={
            resource.status === 'error' ? () => router.replace('/dev/introduction-input') : home
          }
          onLater={home}
          onRetry={retry}
          onPurchase={() => router.push('/dev/payment-guide')}
          onPaymentStatus={() => router.push('/dev/deposit-status?state=pending')}
        />
      </View>
    </View>
  );
}

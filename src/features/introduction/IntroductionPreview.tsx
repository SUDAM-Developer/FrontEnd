import { useEffect, useRef, useState } from 'react';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { Modal, Text, View } from 'react-native';
import { CAN_PREVIEW } from '@/config/review';
import { ActionButton } from '@/components/ActionButton';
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
  const [notice, setNotice] = useState<string | null>(null);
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
          onBack={home}
          onLater={home}
          onRetry={retry}
          onPurchase={() =>
            setNotice(
              '소개서 전문 받기 화면은 연결 준비 중이에요. 이 미리보기에서는 결제나 입금 신청을 실행하지 않아요.',
            )
          }
          onPaymentStatus={() =>
            setNotice(
              '입금 확인 중 상태의 화면 미리보기예요. 실제 입금·승인 상태는 API 연결 후 확인할 수 있어요.',
            )
          }
        />
        <Modal
          visible={notice !== null}
          transparent
          animationType="fade"
          onRequestClose={() => setNotice(null)}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: '#0006',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 24,
            }}
          >
            <View
              style={{
                width: '100%',
                maxWidth: 342,
                borderRadius: 12,
                backgroundColor: '#FFF',
                padding: 24,
                gap: 16,
              }}
            >
              <Text role="heading" style={{ fontSize: 18, lineHeight: 26, fontWeight: '700' }}>
                안내
              </Text>
              <Text style={{ fontSize: 14, lineHeight: 22 }}>{notice}</Text>
              <ActionButton label="확인" onPress={() => setNotice(null)} />
            </View>
          </View>
        </Modal>
      </View>
    </View>
  );
}

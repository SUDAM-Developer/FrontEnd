import { primitive, semantic } from '@/styles/colors';
import { useEffect, useRef, useState } from 'react';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import { CAN_PREVIEW } from '@/config/review';
import { PaymentGuideScreen } from './PaymentGuideScreen';
import { paymentGuidePreviewData } from './previewData';
export function PaymentGuidePreview() {
  const { scenario, state } = useLocalSearchParams<{ scenario?: string; state?: string }>();
  return (
    <Content
      key={`${scenario ?? 'normal'}-${state ?? 'normal'}`}
      scenario={scenario}
      state={state}
    />
  );
}
function Content({ scenario, state }: { scenario?: string; state?: string }) {
  const router = useRouter();
  const [requested, setRequested] = useState(state === 'requested');
  const attempt = useRef(0);
  const transition = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (transition.current) clearTimeout(transition.current);
    },
    [],
  );
  if (!CAN_PREVIEW) return <Redirect href="/home" />;
  function home() {
    router.replace({
      pathname: '/dev/preparation-home',
      params: { state: requested ? 'pending' : 'saved' },
    });
  }
  function diagnosis() {
    router.replace({
      pathname: '/dev/introduction-diagnosis',
      params: { payment: requested ? 'pending' : 'unpaid' },
    });
  }
  async function request(signal: AbortSignal) {
    const current = ++attempt.current;
    await new Promise<void>((resolve, reject) => {
      const canceled = () => {
        clearTimeout(timer);
        reject(new Error('확인을 취소했어요'));
      };
      const timer = setTimeout(() => {
        signal.removeEventListener('abort', canceled);
        if (scenario === 'error' && current === 1) reject(new Error('확인용 저장 실패'));
        else resolve();
      }, 600);
      signal.addEventListener('abort', canceled, { once: true });
    });
    if (!signal.aborted) {
      setRequested(true);
      // 확인용 토스트를 보여준 뒤 승인 대기 화면으로만 이동합니다. 승인 상태를 생성하지 않습니다.
      transition.current = setTimeout(
        () => router.replace({ pathname: '/dev/deposit-status', params: { state: 'pending' } }),
        1800,
      );
    }
  }
  return (
    <View style={{ flex: 1, alignItems: 'center', backgroundColor: primitive.gray[50] }}>
      <View style={{ flex: 1, width: '100%', maxWidth: 440 }}>
        <Text
          style={{
            fontSize: 10,
            lineHeight: 18,
            textAlign: 'center',
            backgroundColor: semantic.surface.warning,
            color: primitive.gray[450],
          }}
        >
          결제 화면 미리보기 · 실제 이체·입금 신청·저장이 아닙니다
        </Text>
        <PaymentGuideScreen
          data={paymentGuidePreviewData}
          initialRequested={requested}
          onBack={diagnosis}
          onLater={home}
          onRequestDeposit={request}
          copySuccessMessage="시안 계좌 문구를 복사했어요"
          requestSuccessMessage="미리보기 · 입금 확인을 요청했어요 · 확인되면 알림이 와요"
        />
      </View>
    </View>
  );
}

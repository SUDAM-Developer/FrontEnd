import { useCallback, useState } from 'react';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getCheckout, getPayment, requestPayment, getPaymentHistory } from '@/apis/payments';
import { useApiResource, apiMessage } from '@/hooks/useApiResource';
import { ApiState } from '@/components/ApiState';
import { ActionButton } from '@/components/ActionButton';
import { BackButton } from '@/components/BackButton';
import { publicStyles as s } from '@/features/parent-links/PublicSections';
import { PaymentGuideScreen } from './PaymentGuideScreen';
import { DepositStatusScreen } from '@/features/deposit-status/DepositStatusScreen';
import { productParam, checkoutView, paymentView } from './apiModel';
import type { Checkout as CheckoutData } from './apiModel';
import { usePendingRefresh } from '@/features/introduction/usePendingRefresh';
export function PaymentCheckoutLive() {
  const { product, notice } = useLocalSearchParams<{ product?: string; notice?: string }>();
  // 커리큘럼 결제에서 묶음 상품으로 바꾼 상태입니다.
  const [bundled, setBundled] = useState(false);
  const upgraded = bundled && product === 'CURRICULUM_PASS';
  const value = upgraded ? 'BUNDLE' : product;
  return (
    <Checkout
      key={value ?? 'BUNDLE'}
      value={value}
      upgraded={upgraded}
      notice={bundled ? undefined : notice}
      onSwitch={() => setBundled(!upgraded)}
    />
  );
}
type CheckoutProps = {
  value?: string;
  upgraded: boolean;
  notice?: string;
  onSwitch: () => void;
};
function Checkout({ value, upgraded, notice, onSwitch }: CheckoutProps) {
  const router = useRouter();
  const [error, setError] = useState('');
  // 새로고침·직접 접속처럼 돌아갈 기록이 없으면 상품에 맞는 화면으로 보냅니다.
  const back = () => {
    if (router.canGoBack()) router.back();
    else router.replace(value === 'CURRICULUM_PASS' || upgraded ? '/curriculum' : '/home');
  };
  const { state, retry } = useApiResource(
    useCallback(
      async (signal: AbortSignal) => {
        const data = await getCheckout(productParam(value), signal);
        // 바꿔 볼 상품의 금액입니다. 조회에 실패하면 전환 안내만 숨깁니다.
        const other =
          upgraded || (data.product === 'CURRICULUM_PASS' && !data.introUnlocked)
            ? await getCheckout(upgraded ? 'CURRICULUM_PASS' : 'BUNDLE', signal).catch(() => null)
            : null;
        return { data, other };
      },
      [value, upgraded],
    ),
  );
  if (state.status !== 'ready')
    return (
      <ApiState
        message={state.status === 'error' ? state.message : undefined}
        onRetry={state.status === 'error' ? retry : undefined}
        onBack={back}
      />
    );
  const { data, other } = state.data;
  if (data.pendingRequestId) return <Redirect href={`/payment/status/${data.pendingRequestId}`} />;
  if (data.product === 'BUNDLE' && data.introUnlocked) return <Redirect href="/introduction" />;
  return (
    <PaymentGuideScreen
      key={`${data.product}:${data.amount}:${data.account.accountNumber}`}
      data={checkoutView(data)}
      initialToast={
        notice === 'pass-required' ? '커리큘럼은 커리큘럼 이용권으로 받아요' : undefined
      }
      offer={other ? bundleOffer(data, other, onSwitch) : undefined}
      totalLabel="총 결제 금액"
      requestError={error}
      onReload={retry}
      requestSuccessMessage="입금 확인을 요청했어요. 승인 전에는 유료 내용이 열리지 않습니다."
      onBack={back}
      onLater={() => router.replace('/home')}
      onRequestDeposit={async (signal) => {
        setError('');
        try {
          const result = await requestPayment(data, signal);
          if (!signal.aborted) router.replace(`/payment/status/${result.paymentRequestId}`);
        } catch (e) {
          if (!signal.aborted) setError(apiMessage(e));
          throw e;
        }
      }}
    />
  );
}
function bundleOffer(current: CheckoutData, other: CheckoutData, onPress: () => void) {
  const price = `${other.amount.toLocaleString('ko-KR')}원`;
  if (current.product === 'BUNDLE') return { title: `커리큘럼만 받기 · ${price}`, onPress };
  const extra = other.amount - current.amount;
  return {
    title: `소개서 전문도 함께 받기 · ${price}`,
    description:
      extra > 0 ? `${extra.toLocaleString('ko-KR')}원만 더하면 소개서 전문까지` : undefined,
    onPress,
  };
}
export function PaymentStatusLive() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <Status key={id} id={typeof id === 'string' ? id : ''} />;
}
function Status({ id }: { id: string }) {
  const router = useRouter();
  const { state, retry } = useApiResource(
    useCallback((signal) => getPayment(id, signal), [id]),
    { keepData: true },
  );
  usePendingRefresh(state.status === 'ready' && state.data.status === 'PENDING', retry);
  const back = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/payment/history');
  };
  if (state.status !== 'ready')
    return (
      <ApiState
        message={state.status === 'error' ? state.message : undefined}
        onRetry={state.status === 'error' ? retry : undefined}
        onBack={back}
      />
    );
  const result = state.data;
  return (
    <DepositStatusScreen
      data={paymentView(result)}
      onRefresh={retry}
      showIntroduction={result.product === 'BUNDLE'}
      subtitle={
        result.status === 'PENDING'
          ? '입금 확인과 승인을 기다리고 있어요. 요청만으로 유료 내용이 열리지는 않습니다.'
          : result.status === 'APPROVED'
            ? '상품 이용 상태는 서버의 승인 결과에 따라 반영됩니다.'
            : '입금자명과 금액을 확인하고 다시 요청해 주세요.'
      }
      onBack={back}
      onHome={() => router.replace('/home')}
      onOpenIntroduction={() => router.push('/introduction')}
      onRequestAgain={() => router.replace(`/payment?product=${result.product}`)}
    />
  );
}
export function PaymentHistoryLive() {
  const router = useRouter();
  const { state, retry } = useApiResource(getPaymentHistory, { keepData: true });
  const back = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/home');
  };
  if (state.status !== 'ready')
    return (
      <ApiState
        message={state.status === 'error' ? state.message : undefined}
        onRetry={state.status === 'error' ? retry : undefined}
        onBack={back}
      />
    );
  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.content}>
        <BackButton onPress={back} />
        <Text role="heading" style={s.title}>
          입금 내역
        </Text>
        {!state.data.length && <Text style={s.text}>입금 요청 내역이 없어요.</Text>}
        {state.data.map((v) => (
          <View key={v.paymentRequestId} style={s.card}>
            <Text style={s.heading}>{v.productName}</Text>
            <Text style={s.text}>
              {v.amount.toLocaleString('ko-KR')}원 · {v.depositorName}
            </Text>
            <Text style={s.text}>
              {v.requestedAt.replace('T', ' ').slice(0, 16)} ·{' '}
              {
                ({ PENDING: '승인 대기', APPROVED: '승인됨', REJECTED: '확인 못함' } as const)[
                  v.status
                ]
              }
            </Text>
            <ActionButton
              label={`${v.productName} 입금 상태 보기`}
              variant="secondary"
              onPress={() => router.push(`/payment/status/${v.paymentRequestId}`)}
            />
          </View>
        ))}
        <ActionButton label="홈으로" variant="secondary" onPress={() => router.replace('/home')} />
      </ScrollView>
    </SafeAreaView>
  );
}

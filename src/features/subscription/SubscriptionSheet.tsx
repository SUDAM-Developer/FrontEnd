import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActionButton } from '@/components/ActionButton';
import { useSubmission } from '@/features/session-record/useSubmission';
import type { SubscriptionOffer } from './types';
import { s } from './styles';
export function SubscriptionSheet({
  offer,
  onClose,
  onRequest,
  onRequested,
  notice,
  errorMessage,
  requestLabel,
  onReload,
  onViewPayment,
}: {
  offer: SubscriptionOffer;
  onClose: () => void;
  /** 호출부에서 입력한 과외 정보 저장과 입금 확인 요청을 처리합니다. */
  onRequest?: (signal: AbortSignal) => Promise<void>;
  onRequested: () => void;
  notice?: string;
  errorMessage?: string;
  requestLabel?: string;
  onReload?: () => void;
  onViewPayment?: () => void;
}) {
  const insets = useSafeAreaInsets();
  const submit = useSubmission();
  function close() {
    if (!submit.pending) onClose();
  }
  function request() {
    if (!onRequest || submit.pending) return;
    void submit.run(onRequest, onRequested);
  }
  return (
    <Modal visible transparent animationType="slide" onRequestClose={close}>
      <View style={s.overlay}>
        <Pressable
          role="button"
          accessibilityLabel="구독 안내 닫기"
          disabled={submit.pending}
          onPress={close}
          style={StyleSheet.absoluteFill}
        />
        <View role="dialog" accessibilityViewIsModal accessibilityLabel="구독 안내" style={s.sheet}>
          <View style={s.handle} />
          <ScrollView style={{ flex: 1 }} contentContainerStyle={s.content} bounces={false}>
            <Text role="heading" style={s.title}>
              두 번째 학생부터는 구독이 필요해요
            </Text>
            <Text style={s.description}>
              학생 1명은 계속 무료예요. 2명부터는 모든 학생의 기록, 정산 리포트, 교육비 안내를 월{' '}
              {offer.monthlyPrice.toLocaleString('ko-KR')}원에 써요. 커리큘럼 이용권은 구독과
              따로예요.
            </Text>
            <View style={s.card}>
              <View style={s.row}>
                <Text style={s.label}>금액</Text>
                <Text style={s.price}>월 {offer.monthlyPrice.toLocaleString('ko-KR')}원</Text>
              </View>
              <View style={[s.row, s.border]}>
                <Text style={s.label}>입금 계좌</Text>
                <Text selectable style={s.value}>
                  {offer.accountLabel}
                </Text>
              </View>
              <View style={[s.row, s.border]}>
                <Text style={s.label}>입금자명</Text>
                <Text selectable style={s.value}>
                  {offer.payerName}
                </Text>
              </View>
            </View>
            {notice && <Text style={s.noticeText}>{notice}</Text>}
            <View style={s.notice}>
              <Text style={s.noticeText}>
                [입금했어요]를 누르면 입력한 과외 정보는 저장되고, 수담이 입금을 확인하면 이어서
                만들 수 있어요.
              </Text>
            </View>
          </ScrollView>
          <View style={[s.footer, { paddingBottom: Math.max(24, insets.bottom) }]}>
            {submit.error && (
              <Text role="alert" style={s.error}>
                {errorMessage ??
                  '입금 확인을 요청하지 못했어요. 입력한 과외 정보는 유지했으니 다시 시도해 주세요.'}
              </Text>
            )}
            {!onRequest && !onViewPayment && (
              <Text style={s.error}>과외 정보 저장·입금 확인 요청 연결을 준비 중이에요.</Text>
            )}
            <ActionButton
              label={requestLabel ?? '입금했어요'}
              fullWidth
              disabled={!onRequest}
              loading={submit.pending}
              onPress={request}
            />
            {onViewPayment && (
              <ActionButton
                label="기존 입금 상태 보기"
                variant="secondary"
                disabled={submit.pending}
                onPress={onViewPayment}
              />
            )}
            {onReload && (
              <ActionButton
                label="구독 안내 다시 불러오기"
                variant="secondary"
                disabled={submit.pending}
                onPress={onReload}
              />
            )}
            <ActionButton
              label="다음에 할게요"
              fullWidth
              variant="secondary"
              disabled={submit.pending}
              onPress={close}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

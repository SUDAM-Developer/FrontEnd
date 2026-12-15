import { useCallback, useState } from 'react';
import { useRouter } from 'expo-router';
import { Modal, View } from 'react-native';
import { getCheckout } from '@/apis/payments';
import {
  getCurrentTutoringDraft,
  saveTutoringDraft,
  UncertainDraftError,
} from '@/apis/tutoringDrafts';
import type { TutoringCreateRequest } from '@/features/tutoring/createModel';
import { useApiResource, apiMessage } from '@/hooks/useApiResource';
import { ApiState } from '@/components/ApiState';
import { ActionButton } from '@/components/ActionButton';
import { SubscriptionSheet } from './SubscriptionSheet';
export function LiveSubscription({
  body,
  onClose,
  onSaved,
}: {
  body: TutoringCreateRequest;
  onClose: () => void;
  onSaved: () => void;
}) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [uncertain, setUncertain] = useState(false);
  const { state, retry } = useApiResource(
    useCallback(async (signal) => {
      const [offer, draft] = await Promise.all([
        getCheckout('SUBSCRIPTION', signal),
        getCurrentTutoringDraft(signal),
      ]);
      return { offer, draft };
    }, []),
  );
  if (state.status !== 'ready')
    return (
      <Modal visible transparent animationType="slide" onRequestClose={onClose}>
        <View style={{ flex: 1, justifyContent: 'center', backgroundColor: '#0006', padding: 24 }}>
          <View style={{ backgroundColor: '#fff', padding: 24, gap: 16 }}>
            <ApiState
              message={state.status === 'error' ? state.message : undefined}
              onRetry={state.status === 'error' ? retry : undefined}
            />
            <ActionButton label="구독 안내 닫기" variant="secondary" onPress={onClose} />
          </View>
        </View>
      </Modal>
    );
  const { offer, draft } = state.data;
  return (
    <SubscriptionSheet
      offer={{
        monthlyPrice: offer.amount,
        payerName: offer.depositorName,
        accountLabel: `${offer.account.bankName} ${offer.account.accountNumber} ${offer.account.accountHolder}`,
      }}
      notice={
        offer.pendingRequestId
          ? '이미 구독 입금을 확인하고 있어요. 현재 입력은 이 화면에 유지되며, 기존 저장본을 덮어쓰지 않습니다.'
          : draft
            ? `저장해 둔 ${draft.studentName} 학생의 과외를 이번 입력으로 바꾸고 입금 확인을 요청합니다.`
            : undefined
      }
      errorMessage={error || undefined}
      requestLabel={
        uncertain
          ? '저장 결과 다시 확인'
          : draft && !offer.pendingRequestId
            ? '저장본을 바꾸고 입금했어요'
            : '입금했어요'
      }
      onClose={onClose}
      onReload={retry}
      onViewPayment={
        offer.pendingRequestId
          ? () => {
              onClose();
              router.push(`/payment/status/${offer.pendingRequestId}`);
            }
          : undefined
      }
      onRequest={
        offer.pendingRequestId && !uncertain
          ? undefined
          : async (signal) => {
              setError('');
              try {
                await saveTutoringDraft(body, offer, signal);
              } catch (e) {
                if (!signal.aborted) {
                  setError(
                    e instanceof TypeError
                      ? '연결을 확인하지 못했어요. 입력 내용은 유지됩니다.'
                      : apiMessage(e),
                  );
                  setUncertain((previous) => previous || e instanceof UncertainDraftError);
                }
                throw e;
              }
            }
      }
      onRequested={onSaved}
    />
  );
}

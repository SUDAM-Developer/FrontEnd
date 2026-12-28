import { useCallback, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getParentInvoice, requestParentConfirmation } from '@/apis/parentTutoring';
import { useApiResource, apiMessage } from '@/hooks/useApiResource';
import { ActionButton } from '@/components/ActionButton';
import { copyText } from '@/utils/copyText';
import { useSubmission } from '@/features/session-record/useSubmission';
import { ParentLinkState } from './ParentLinkState';
import { publicStyles as s } from './PublicSections';
import { mayRequestConfirmation } from './publicModel';
import type { ParentInvoice } from './publicModel';
const labels = {
  PENDING: '입금 대기',
  PARTIAL: '일부 입금',
  CONFIRM_REQUESTED: '입금 확인 중',
  PAID: '입금 완료',
  CANCELED: '취소된 교육비',
};
const won = (v: number) => `${v.toLocaleString('ko-KR')}원`;
export function ParentInvoiceLink() {
  const params = useLocalSearchParams<{ token?: string; invoiceId?: string }>();
  const token = typeof params.token === 'string' ? params.token : '';
  const id = typeof params.invoiceId === 'string' ? params.invoiceId : '';
  return <Content key={`${token}:${id}`} token={token} id={id} />;
}
function Content({ token, id }: { token: string; id: string }) {
  const { state, retry } = useApiResource(
    useCallback((signal) => getParentInvoice(token, id, signal), [token, id]),
  );
  const [latest, setLatest] = useState<{ source: ParentInvoice; value: ParentInvoice } | null>(
    null,
  );
  const [message, setMessage] = useState('');
  const submit = useSubmission();
  if (state.status !== 'ready')
    return state.status === 'error' ? (
      <ParentLinkState message={state.message} onRetry={retry} />
    ) : (
      <SafeAreaView style={s.safe}>
        <Text style={s.text}>교육비 안내를 불러오는 중이에요</Text>
      </SafeAreaView>
    );
  const source = state.data;
  const d = latest?.source === source ? latest.value : source;
  async function confirm(signal: AbortSignal) {
    setMessage('');
    try {
      return await requestParentConfirmation(token, id, signal);
    } catch (error) {
      // 응답 유실·이미 요청됨은 서버를 재조회해 확정된 상태를 반영합니다.
      try {
        const current = await getParentInvoice(token, id, signal);
        if (!signal.aborted) setLatest({ source, value: current });
        if (['CONFIRM_REQUESTED', 'PAID'].includes(current.status)) return current;
      } catch {
        /* 원래 오류 안내 유지 */
      }
      if (!signal.aborted) setMessage(apiMessage(error));
      throw error;
    }
  }
  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.content}>
        <Text role="heading" style={s.title}>
          교육비 안내
        </Text>
        <View style={s.card}>
          <Text style={s.heading}>
            {d.studentName} 학생 · {d.invoiceName}
          </Text>
          <Text style={s.text}>{d.teacherName} 선생님</Text>
          <Text style={s.text}>
            {d.settlementSessionCount}회차 · {d.paymentTiming === 'PREPAID' ? '선불' : '후불'}
          </Text>
        </View>
        <View style={s.card}>
          <Text style={s.heading}>{won(d.amount)}</Text>
          <Text style={s.text}>입금 확인된 금액 {won(d.paidAmount)}</Text>
          <Text style={s.text}>남은 금액 {won(Math.max(0, d.balance))}</Text>
          <Text role="status" style={s.note}>
            {labels[d.status]}
          </Text>
          {(d.previousUnpaidAmount ?? 0) > 0 && (
            <Text style={s.text}>지난 미납액 {won(d.previousUnpaidAmount!)}</Text>
          )}
          {d.adjustmentReason && <Text style={s.text}>수정 사유: {d.adjustmentReason}</Text>}
        </View>
        {d.status !== 'CANCELED' && (
          <View style={s.card}>
            <Text style={s.heading}>입금 계좌</Text>
            <Text selectable style={s.text}>
              {d.account.bankName} {d.account.accountNumber} {d.account.accountHolder}
            </Text>
            <ActionButton
              label="계좌 복사"
              variant="secondary"
              onPress={() =>
                void copyText(d.account.accountNumber)
                  .then(() => setMessage('계좌번호를 복사했어요.'))
                  .catch((error) => setMessage(apiMessage(error)))
              }
            />
          </View>
        )}
        {message && (
          <Text role="status" style={s.note}>
            {message}
          </Text>
        )}
        {mayRequestConfirmation(d) ? (
          <>
            <Text style={s.text}>
              실제 이체 후 눌러 주세요. 선생님이 통장을 확인하면 입금 완료로 바뀝니다.
            </Text>
            <ActionButton
              label="입금했어요"
              loading={submit.pending}
              onPress={() =>
                void submit.run(confirm, (value) => {
                  setLatest({ source, value });
                  setMessage('선생님께 입금 확인을 요청했어요.');
                })
              }
            />
          </>
        ) : (
          <Text style={s.text}>
            {d.status === 'CONFIRM_REQUESTED'
              ? '선생님이 입금을 확인하고 있어요.'
              : d.status === 'PAID'
                ? '입금 확인이 완료됐어요.'
                : '현재 입금 확인을 요청할 수 없어요.'}
          </Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

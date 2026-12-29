import { useCallback, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { Pressable, Text, View, StyleSheet } from 'react-native';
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
import { PublicDocumentFrame, PublicDocumentHero } from './PublicDocumentFrame';
import { semantic } from '@/styles/colors';
import { typography } from '@/styles/typography';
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
    <ParentInvoiceDocumentScreen
      data={d}
      message={message}
      pending={submit.pending}
      onCopy={() => {
        void copyText(d.account.accountNumber)
          .then(() => setMessage('계좌번호를 복사했어요.'))
          .catch((error) => setMessage(apiMessage(error)));
      }}
      onConfirm={() => {
        void submit.run(confirm, (value) => {
          setLatest({ source, value });
          setMessage('선생님께 입금 확인을 요청했어요.');
        });
      }}
    />
  );
}

export function ParentInvoiceDocumentScreen({
  data: d,
  message,
  pending,
  onCopy,
  onConfirm,
}: {
  data: ParentInvoice;
  message: string;
  pending: boolean;
  onCopy: () => void;
  onConfirm: () => void;
}) {
  return (
    <PublicDocumentFrame
      title="교육비 안내"
      footer={
        mayRequestConfirmation(d) ? (
          <>
            <ActionButton label="입금했어요" loading={pending} onPress={onConfirm} />
            <Text style={styles.hint}>
              실제 이체 후 눌러 주세요. 선생님이 통장을 확인하면 입금 완료로 바뀝니다.
            </Text>
          </>
        ) : (
          <Text role="status" style={styles.hint}>
            {d.status === 'CONFIRM_REQUESTED'
              ? '선생님이 입금을 확인하고 있어요.'
              : d.status === 'PAID'
                ? '입금 확인이 완료됐어요.'
                : '현재 입금 확인을 요청할 수 없어요.'}
          </Text>
        )
      }
    >
      <PublicDocumentHero
        graphic="payment"
        title={`${d.studentName} 학생 · ${d.invoiceName}`}
        details={[
          `${d.teacherName} 선생님`,
          `${d.settlementSessionCount}회차 · ${d.paymentTiming === 'PREPAID' ? '선불' : '후불'}`,
        ]}
      />
      <View style={styles.sections}>
        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.strong}>총 교육비</Text>
            <Text style={styles.strong}>{won(d.amount)}</Text>
          </View>
          <View style={styles.rule} />
          <View style={styles.row}>
            <Text style={styles.label}>입금 확인된 금액</Text>
            <Text style={styles.paid}>{won(d.paidAmount)}</Text>
          </View>
          <View style={styles.rule} />
          <View style={styles.row}>
            <Text style={[styles.label, d.balance > 0 && styles.warning]}>미입금액</Text>
            <Text style={[styles.balance, d.balance > 0 && styles.warning]}>
              {won(Math.max(0, d.balance))}
            </Text>
          </View>
          {(d.previousUnpaidAmount ?? 0) > 0 && (
            <>
              <View style={styles.rule} />
              <View style={styles.row}>
                <Text style={styles.label}>지난 미납액</Text>
                <Text style={styles.paid}>{won(d.previousUnpaidAmount!)}</Text>
              </View>
            </>
          )}
          {Boolean(d.adjustmentReason) && (
            <Text style={styles.detail}>수정 사유: {d.adjustmentReason}</Text>
          )}
          {['CONFIRM_REQUESTED', 'PAID', 'CANCELED'].includes(d.status) && (
            <Text role="status" style={styles.status}>
              {labels[d.status]}
            </Text>
          )}
        </View>
        {d.status !== 'CANCELED' && (
          <View style={[styles.card, styles.accountCard]}>
            <View style={styles.row}>
              <Text style={[styles.label, styles.accountLabel]}>입금 계좌</Text>
              <Text selectable style={styles.accountNumber}>
                {d.account.bankName} {d.account.accountNumber} {d.account.accountHolder}
              </Text>
            </View>
            <Pressable
              role="button"
              accessibilityLabel="계좌 복사하기"
              style={styles.copy}
              onPress={onCopy}
            >
              <Text style={styles.copyText}>계좌 복사하기</Text>
            </Pressable>
          </View>
        )}
        {Boolean(message) && (
          <Text role="status" style={styles.status}>
            {message}
          </Text>
        )}
      </View>
    </PublicDocumentFrame>
  );
}
const styles = StyleSheet.create({
  sections: { paddingHorizontal: 24, paddingTop: 28, gap: 12 },
  card: {
    paddingHorizontal: 16,
    paddingVertical: 20,
    gap: 12,
    borderRadius: 8,
    backgroundColor: semantic.surface.subtle,
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  strong: { ...typography.body[4].semiBold, color: semantic.text.default.strong, flexShrink: 1 },
  label: { ...typography.body[4].semiBold, color: semantic.text.default.normal, flexShrink: 1 },
  paid: {
    ...typography.body[4].semiBold,
    color: semantic.text.default.weak,
    flexShrink: 1,
    textAlign: 'right',
  },
  balance: {
    ...typography.body[2].semiBold,
    color: semantic.text.default.normal,
    flexShrink: 1,
    textAlign: 'right',
  },
  warning: { color: semantic.text.feedback.warning },
  rule: { height: StyleSheet.hairlineWidth, backgroundColor: semantic.border.default },
  accountCard: { gap: 16 },
  accountLabel: { flexShrink: 0 },
  accountNumber: {
    ...typography.body[4].medium,
    color: semantic.text.default.neutral,
    flexShrink: 1,
    textAlign: 'right',
  },
  copy: {
    padding: 12,
    borderRadius: 4,
    backgroundColor: semantic.surface.focused,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copyText: { ...typography.body[4].semiBold, color: semantic.text.brand.assistive },
  detail: { ...typography.body[5].medium, color: semantic.text.default.normal },
  status: { ...typography.body[4].medium, color: semantic.text.brand.assistive },
  hint: { ...typography.body[5].medium, color: semantic.text.default.weak, textAlign: 'center' },
});

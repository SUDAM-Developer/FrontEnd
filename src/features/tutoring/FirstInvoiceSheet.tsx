import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { semantic } from '@/styles/colors';
import { BottomDim } from '@/components/BottomDim';
import { BottomSheet, useBottomSheet } from '@/components/BottomSheet';
import { ActionButton } from '@/components/ActionButton';
import { FullPaymentConfirmDialog } from '@/features/income/FullPaymentConfirmDialog';
import { Toast } from '@/components/Toast';
import { getInvoices, confirmPayment } from '@/apis/billing';
import { getStudentDetail } from '@/apis/studentDetail';
import { useApiResource } from '@/hooks/useApiResource';
import { useSubmission } from '@/features/session-record/useSubmission';
import { useKakaoShare } from '@/features/sharing/useKakaoShare';

/** S10 · T-37. 생성된 첫 청구서만 조회하며 선불 여부와 입금 상태를 서버에서 확인합니다. */
export function FirstInvoiceSheet({
  invoiceId,
  tutoringId,
  onClose,
  onPaid,
  onShare,
  uncertain,
  setUncertain,
}: {
  invoiceId: number;
  tutoringId: number;
  onClose: () => void;
  onPaid: () => void;
  onShare: () => void;
  uncertain: boolean;
  setUncertain: (value: boolean) => void;
}) {
  const sheet = useBottomSheet();
  const insets = useSafeAreaInsets();
  const submission = useSubmission();
  const [confirmFull, setConfirmFull] = useState(false);
  const { state, retry } = useApiResource(
    useCallback(
      async (signal) => {
        const [list, detail] = await Promise.all([
          getInvoices(signal),
          getStudentDetail(String(tutoringId), signal),
        ]);
        const invoice = list.items.find(
          (v) => v.invoiceId === invoiceId && v.tutoringId === tutoringId,
        );
        if (
          !invoice ||
          invoice.status === 'CANCELED' ||
          detail.currentPolicy.paymentTiming !== 'PREPAID'
        )
          throw new Error('첫 선불 교육비 안내를 확인할 수 없어요. 수입 화면에서 확인해 주세요.');
        return { invoice, detail };
      },
      [invoiceId, tutoringId],
    ),
  );
  const close = () => {
    if (!submission.pending) sheet.close(onClose);
  };
  const data = state.status === 'ready' ? state.data : null;
  const paid = data?.invoice.status === 'PAID';
  return (
    <>
      <BottomSheet
        sheet={sheet}
        accessibilityLabel="첫 교육비 안내"
        dismissLabel="첫 교육비 안내 닫기"
        onDismiss={close}
        dismissDisabled={submission.pending}
        busy={submission.pending}
        style={[s.sheet, { paddingBottom: Math.max(24, insets.bottom) }]}
      >
        <View style={s.handle} />
        <ScrollView style={{ flex: 1 }} contentContainerStyle={s.content}>
          <Text role="heading" style={s.title}>
            첫 교육비를 안내할까요?
          </Text>
          {data ? (
            <>
              <Text style={s.description}>
                선불이라 첫 {data.detail.currentPolicy.settlementSessionCount}회차 교육비를 먼저
                안내해요. 이미 받았다면 입금 완료로 기록해요.
              </Text>
              <View style={s.card}>
                <View style={s.row}>
                  <Text style={s.label}>
                    {data.invoice.studentName} · 첫{' '}
                    {data.detail.currentPolicy.settlementSessionCount}회차
                  </Text>
                  <Text style={s.amount}>{data.invoice.amount.toLocaleString('ko-KR')}원</Text>
                </View>
                <View style={s.divider} />
                <View style={s.row}>
                  <Text style={s.label}>입금 계좌</Text>
                  <Text style={s.account}>
                    {data.detail.currentPolicy.account.bankName} ****
                    {data.detail.currentPolicy.account.accountNumber.slice(-4)}{' '}
                    {data.detail.currentPolicy.account.accountHolder}
                  </Text>
                </View>
              </View>
              {paid && (
                <Text role="status" style={s.description}>
                  이미 입금 완료로 기록된 교육비예요.
                </Text>
              )}
            </>
          ) : (
            <Text role={state.status === 'error' ? 'alert' : undefined} style={s.description}>
              {state.status === 'error' ? state.message : '첫 교육비 안내를 불러오는 중이에요.'}
            </Text>
          )}
          {submission.error && (
            <Text role="alert" style={s.error}>
              입금 결과를 확인하지 못했어요. 다시 기록하지 말고 입금 상태를 조회해 주세요.
            </Text>
          )}
        </ScrollView>
        <View style={s.actions}>
          <BottomDim color={semantic.surface.subtle} />
          {(state.status === 'error' || uncertain) && (
            <ActionButton
              label="입금 상태 다시 확인"
              variant="secondary"
              disabled={submission.pending}
              onPress={retry}
            />
          )}
          <ActionButton
            label="카톡으로 보내기"
            disabled={!data || paid || uncertain || submission.pending}
            onPress={() => sheet.close(onShare)}
          />
          <ActionButton
            label={paid ? '입금 완료 확인' : '이미 받았어요'}
            variant="text"
            disabled={!data || (uncertain && !paid)}
            loading={submission.pending}
            onPress={() => {
              if (paid) {
                sheet.close(onPaid);
                return;
              }
              setConfirmFull(true);
            }}
          />
        </View>
        {confirmFull && data && (
          <FullPaymentConfirmDialog
            studentName={data.invoice.studentName}
            amount={data.invoice.amount}
            onCancel={() => setConfirmFull(false)}
            onConfirm={() => {
              setConfirmFull(false);
              void submission.run(
                async (signal) => {
                  // 전액 확인 전 최신 상태를 조회해 이미 완료된 청구서에 중복 입금하지 않습니다.
                  const current = (await getInvoices(signal)).items.find(
                    (v) => v.invoiceId === invoiceId && v.tutoringId === tutoringId,
                  );
                  if (!current || current.status === 'CANCELED')
                    throw new Error('청구서 상태를 확인해 주세요.');
                  if (current.status === 'PAID') return;
                  setUncertain(true);
                  const result = await confirmPayment(String(invoiceId), undefined, signal);
                  if (result.item.invoiceId !== invoiceId || result.item.status !== 'PAID')
                    throw new Error('입금 상태를 확인해 주세요.');
                },
                () => sheet.close(onPaid),
              );
            }}
          />
        )}
      </BottomSheet>
    </>
  );
}

/** 시트를 닫은 뒤에도 공유 다이얼로그와 완료 토스트를 유지합니다. */
export function FirstInvoiceAction({
  invoiceId,
  tutoringId,
  autoOpen = false,
  onDone,
}: {
  invoiceId: number;
  tutoringId: number;
  /** 버튼 없이 시트를 바로 엽니다. */
  autoOpen?: boolean;
  /** 안내를 마치거나 닫으면 불립니다. */
  onDone?: () => void;
}) {
  const sharing = useKakaoShare();
  const [open, setOpen] = useState(autoOpen);
  const [uncertain, setUncertain] = useState(false);
  const [toast, setToast] = useState(false);
  const hideToast = useCallback(() => {
    setToast(false);
    onDone?.();
  }, [onDone]);
  return (
    <>
      {!autoOpen && (
        <ActionButton
          label="첫 교육비 안내 보내기"
          variant="secondary"
          onPress={() => setOpen(true)}
        />
      )}
      {open && (
        <FirstInvoiceSheet
          uncertain={uncertain}
          setUncertain={setUncertain}
          invoiceId={invoiceId}
          tutoringId={tutoringId}
          onClose={() => {
            setOpen(false);
            onDone?.();
          }}
          onShare={() => {
            setOpen(false);
            void sharing
              .share({ kind: 'FIRST_INVOICE', sourceId: invoiceId, tutoringId })
              .catch(() => {})
              .finally(() => onDone?.());
          }}
          onPaid={() => {
            setOpen(false);
            setToast(true);
          }}
        />
      )}
      {sharing.dialog}
      {toast && (
        <Toast tone="dark" message="첫 교육비를 입금 완료로 기록했어요" onHide={hideToast} />
      )}
    </>
  );
}
const s = StyleSheet.create({
  sheet: {
    width: '100%',
    maxWidth: 440,
    height: 500,
    maxHeight: '95%',
    backgroundColor: '#FBFBFF',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  handle: {
    width: 56,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E8EBF3',
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 24,
  },
  content: { paddingHorizontal: 24, gap: 12, paddingBottom: 20 },
  title: { fontSize: 20, lineHeight: 28, fontWeight: '700', color: '#0F1117' },
  description: { fontSize: 14, lineHeight: 20, color: '#8B8F99' },
  card: { backgroundColor: '#F6F7FB', padding: 12, marginTop: 8, gap: 16 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  label: { fontSize: 14, color: '#0F1117', flexShrink: 1 },
  amount: { fontSize: 14, fontWeight: '600', color: '#0075FF' },
  account: { fontSize: 14, color: '#2D303D', flex: 1, textAlign: 'right' },
  divider: { height: 1, backgroundColor: '#E8EBF3' },
  actions: { paddingHorizontal: 24, gap: 12 },
  error: { fontSize: 13, color: '#C43434', lineHeight: 19 },
});

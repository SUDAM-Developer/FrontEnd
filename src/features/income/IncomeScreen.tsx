import { apiMessage } from '@/hooks/useApiResource';
import { useEffect, useState } from 'react';
import { Image } from 'expo-image';
import outstandingIcon from '../../../assets/images/icons/income-outstanding.svg';
import receivedIcon from '../../../assets/images/icons/income-received.svg';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActionButton } from '@/components/ActionButton';
import { IncomeGraphic } from '@/components/IncomeGraphic';
import { s } from './styles';
import { DelayedIncomeSkeleton } from './IncomeSkeleton';
import { InvoiceCard } from './InvoiceCard';
import { PaymentSheet } from './PaymentSheet';
import { groupLabel, incomeFilters, invoiceGroup, paymentReminderText, won } from './types';
import type { IncomeData, IncomeFilter, IncomeGroup, IncomeInvoice, IncomeState } from './types';
type Props = {
  state: IncomeState;
  onRetry?: () => void;
  onConfirmPayment?: (id: string, amount?: number) => Promise<IncomeInvoice>;
  onResend?: (id: string, participantId: number, message: string) => Promise<void>;
  initialFilter?: IncomeFilter;
  onShareInvoice?: (invoice: IncomeInvoice) => Promise<void>;
};
export function IncomeScreen({
  state,
  onRetry,
  onConfirmPayment,
  onResend,
  onShareInvoice,
  initialFilter = 'all',
}: Props) {
  const [filter, setFilter] = useState<IncomeFilter>(initialFilter);
  const [selected, setSelected] = useState<IncomeInvoice | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [cached, setCached] = useState<IncomeData | null>(
    state.status === 'ready' ? state.data : null,
  );
  const [lastData, setLastData] = useState(state.status === 'ready' ? state.data : null);
  if (state.status === 'ready' && state.data !== lastData) {
    setLastData(state.data);
    setCached(state.data);
  }
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(timer);
  }, [toast]);
  const data = state.status === 'ready' ? state.data : cached;
  const groups: IncomeGroup[] =
    filter === 'all' ? ['confirmation', 'unpaid', 'partial', 'paid'] : [filter];
  const empty =
    !!data &&
    !data.invoices.some((invoice) => {
      const group = invoiceGroup(invoice);
      return group && (filter === 'all' || group === filter);
    });
  async function confirm(amount?: number) {
    if (!selected || !onConfirmPayment) throw new Error('입금 확인을 연결하지 못했어요.');
    const result = await onConfirmPayment(selected.id, amount);
    setCached((current) =>
      current
        ? {
            ...current,
            invoices: current.invoices.map((invoice) =>
              invoice.id === result.id ? result : invoice,
            ),
          }
        : current,
    );
    setSelected(result);
    if (invoiceGroup(result) === 'paid') {
      setSelected(null);
      setFilter('paid');
      setSavedId(null);
      setToast('전액 입금으로 기록되었어요');
    } else {
      setSavedId(result.id);
      setToast('정산 현황에 일부 입금으로 기록되었어요');
    }
    return result;
  }
  return (
    <SafeAreaView edges={['top']} style={s.safe}>
      <View style={s.phone}>
        <View style={s.header}>
          <Text role="heading" style={s.title}>
            수입
          </Text>
        </View>
        <ScrollView
          style={s.scroll}
          contentContainerStyle={s.content}
          keyboardShouldPersistTaps="handled"
        >
          {data ? (
            <>
              <View style={s.summary}>
                <Text style={s.summaryLabel}>이번달 총 예상 수입</Text>
                <Text style={s.amount}>{won(data.summary.expectedAmount)}</Text>
                <View style={s.totals}>
                  <View style={s.totalColumn}>
                    <View style={s.totalLabel}>
                      <Image source={receivedIcon} style={s.totalIcon} accessible={false} />
                      <Text style={s.subtle}>입금</Text>
                    </View>
                    <Text style={s.totalAmount}>{won(data.summary.receivedAmount)}</Text>
                  </View>
                  <View style={s.separator} />
                  <View style={s.totalColumn}>
                    <View style={s.totalLabel}>
                      <Image source={outstandingIcon} style={s.totalIcon} accessible={false} />
                      <Text style={[s.subtle, s.orange]}>미정산</Text>
                    </View>
                    <Text style={[s.totalAmount, s.orange]}>
                      {won(data.summary.outstandingAmount)}
                    </Text>
                  </View>
                </View>
              </View>
              <View style={s.sectionDivider} />
              <View style={s.students}>
                <Text role="heading" style={s.sectionTitle}>
                  정산 현황
                </Text>
                <View role="tablist" accessibilityLabel="정산 상태 필터" style={s.tabs}>
                  {incomeFilters.map((item) => (
                    <Pressable
                      key={item.id}
                      role="tab"
                      accessibilityLabel={item.label}
                      accessibilityState={{ selected: item.id === filter }}
                      aria-selected={item.id === filter}
                      onPress={() => setFilter(item.id)}
                      style={[s.tab, item.id === filter && s.activeTab]}
                    >
                      <Text style={[s.tabText, item.id === filter && s.activeTabText]}>
                        {item.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                {state.status === 'error' && (
                  <View style={s.error}>
                    <Text role="alert" style={s.errorText}>
                      최신 현황을 불러오지 못했어요. 마지막으로 확인한 내용을 표시하고 있어요.
                    </Text>
                    {onRetry && <ActionButton label="다시 시도" onPress={onRetry} />}
                  </View>
                )}
                {empty ? (
                  <View style={s.empty}>
                    <Text style={s.emptyText}>
                      이번달 {filter === 'all' ? '정산' : groupLabel[filter]} 현황이{'\n'}아직
                      없어요
                    </Text>
                    <IncomeGraphic size={88} />
                  </View>
                ) : (
                  groups.map((group) => {
                    const invoices = data.invoices.filter(
                      (invoice) => invoiceGroup(invoice) === group,
                    );
                    return invoices.length > 0 ? (
                      <View key={group} style={s.group}>
                        <Text role="heading" style={s.groupTitle}>
                          {groupLabel[group]}
                        </Text>
                        <View style={s.list}>
                          {invoices.map((invoice) => (
                            <InvoiceCard
                              key={invoice.id}
                              invoice={invoice}
                              onShare={
                                onShareInvoice
                                  ? () =>
                                      void onShareInvoice(invoice)
                                        .then(() => setToast('교육비 안내 발송 확인을 저장했어요.'))
                                        .catch((error) => setToast(apiMessage(error)))
                                  : undefined
                              }
                              onConfirm={() => setSelected(invoice)}
                            />
                          ))}
                        </View>
                      </View>
                    ) : null;
                  })
                )}
                {data.invoices.some((invoice) => invoiceGroup(invoice) !== null) && (
                  <Text style={s.hint}>
                    학부모님이 입금하면 알려드려요. 통장을 확인하고 체크해 주세요.
                  </Text>
                )}
              </View>
            </>
          ) : state.status === 'loading' ? (
            <DelayedIncomeSkeleton />
          ) : (
            <View style={s.error}>
              <Text role="alert" style={s.errorText}>
                {state.status === 'error' ? state.message : '수입 정보를 불러올 수 없어요.'}
              </Text>
              {onRetry && <ActionButton label="다시 시도" onPress={onRetry} />}
            </View>
          )}
        </ScrollView>
        {toast && !selected && (
          <View style={s.toastSlot}>
            <View role="status" accessibilityLiveRegion="polite" style={s.toast}>
              <Text style={s.toastText}>{toast}</Text>
            </View>
          </View>
        )}
      </View>
      {selected && (
        <PaymentSheet
          key={selected.id}
          invoice={selected}
          onClose={() => {
            if (savedId === selected.id) {
              setFilter('partial');
              setToast('정산 현황에 일부 입금으로 기록되었어요');
            }
            setSavedId(null);
            setSelected(null);
          }}
          onConfirm={confirm}
          onResend={async (participantId) => {
            if (!onResend) throw new Error('입금 안내 공유를 연결하지 못했어요.');
            await onResend(selected.id, participantId, paymentReminderText(selected));
            setSelected(null);
            setFilter('partial');
            setSavedId(null);
            setToast(`${selected.studentName} 학부모님께 일부 입금 안내를 공유했어요`);
          }}
        />
      )}
    </SafeAreaView>
  );
}

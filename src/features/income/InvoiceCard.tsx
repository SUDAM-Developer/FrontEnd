import { ActionButton } from '@/components/ActionButton';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { s } from './styles';
import { groupLabel, invoiceGroup, paymentTime, remainingAmount, won } from './types';
import type { IncomeInvoice } from './types';
export function InvoiceCard({
  invoice,
  onConfirm,
  onShare,
}: {
  invoice: IncomeInvoice;
  onConfirm: () => void;
  onShare?: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const group = invoiceGroup(invoice);
  if (!group) return null;
  const paid = group === 'paid';
  const pending = group === 'confirmation' || group === 'unpaid';
  const body = (
    <>
      <View style={s.cardHeader}>
        <Text style={s.student}>{invoice.studentName}</Text>
        <View style={[s.badge, paid && s.paidBadge]}>
          <Text style={[s.badgeText, paid && s.paidText]}>
            {group === 'confirmation' ? 'Ⓝ ' : ''}
            {groupLabel[group]}
          </Text>
        </View>
      </View>
      <Text style={[s.billAmount, pending && s.orange]}>청구 {won(invoice.billedAmount)}</Text>
    </>
  );
  return (
    <View style={s.card}>
      {paid ? (
        body
      ) : (
        <Pressable
          role="button"
          accessibilityLabel={`${invoice.studentName}, ${groupLabel[group]}, 청구 ${won(invoice.billedAmount)}`}
          accessibilityHint="입금 여부 확인 열기"
          onPress={onConfirm}
          style={({ pressed }) => pressed && s.cardPressed}
        >
          {body}
        </Pressable>
      )}
      {group === 'partial' ? (
        <View style={s.note}>
          <Pressable
            role="button"
            accessibilityLabel={`${invoice.studentName} 입금 내역 ${expanded ? '접기' : '펼치기'}`}
            accessibilityState={{ expanded }}
            aria-expanded={expanded}
            onPress={() => setExpanded((value) => !value)}
            style={s.noteRow}
          >
            <Text style={s.balanceText}>미정산액 {won(remainingAmount(invoice))}</Text>
            <Text style={s.chevron}>{expanded ? '⌃' : '⌄'}</Text>
          </Pressable>
          {expanded && (
            <View style={s.history}>
              <Text style={s.noteText}>입금액 {won(invoice.receivedAmount)}</Text>
              <Text style={s.noteText}>{paymentTime(invoice.statusAt)}</Text>
            </View>
          )}
        </View>
      ) : (
        <View style={s.note}>
          {group === 'confirmation' ? (
            <View style={s.noteRow}>
              <Text style={s.noteText}>학부모님이 입금절차를 밟았어요</Text>
              <Text style={s.noteText}>{paymentTime(invoice.statusAt, true)}</Text>
            </View>
          ) : paid ? (
            <Text style={[s.noteText, { textAlign: 'right' }]}>
              {paymentTime(invoice.statusAt) || '입금 확인 완료'}
            </Text>
          ) : (
            <Text style={s.noteText}>
              {invoice.statusLineType === 'REMINDER_SCHEDULED'
                ? '미입금시 다음 수업 전날 선생님께 확인 알림이 가요'
                : invoice.statusLineType === 'RESENT'
                  ? '학부모님께 입금 안내를 다시 공유했어요'
                  : (invoice.statusLine ?? '아직 확인된 입금이 없어요')}
            </Text>
          )}
        </View>
      )}
      {!paid && onShare && (
        <ActionButton label="교육비 안내 보내기" variant="secondary" size="M" onPress={onShare} />
      )}
    </View>
  );
}

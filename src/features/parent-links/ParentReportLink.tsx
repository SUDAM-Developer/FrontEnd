import { useCallback, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getParentReport } from '@/apis/parentReport';
import type { ParentReport } from '@/apis/parentReport';
import {
  getParentInvoice,
  getParentTutoring,
  requestParentConfirmation,
} from '@/apis/parentTutoring';
import { getParentCalendarSubscription } from '@/apis/calendarSubscription';
import { ActionButton } from '@/components/ActionButton';
import { CalendarSubscriptionSheet } from '@/features/schedule/CalendarSubscriptionSheet';
import { useSubmission } from '@/features/session-record/useSubmission';
import { formatPeriod, formatWon, givenName } from '@/features/report/types';
import { useApiResource, apiMessage } from '@/hooks/useApiResource';
import { semantic as c } from '@/styles/colors';
import { typography as t } from '@/styles/typography';
import { copyText } from '@/utils/copyText';
import { ParentLinkState } from './ParentLinkState';
import { mayRequestConfirmation } from './publicModel';
import type { ParentInvoice } from './publicModel';

export function ParentReportLink() {
  const { token, reportId } = useLocalSearchParams<{ token?: string; reportId?: string }>();
  const linkToken = typeof token === 'string' ? token : '';
  const id = typeof reportId === 'string' ? reportId : '';
  return <Content key={`${linkToken}:${id}`} linkToken={linkToken} id={id} />;
}
function Content({ linkToken, id }: { linkToken: string; id: string }) {
  const { state, retry } = useApiResource(
    useCallback((signal) => getParentReport(linkToken, id, signal), [linkToken, id]),
  );
  if (state.status === 'error') return <ParentLinkState message={state.message} onRetry={retry} />;
  if (state.status === 'loading')
    return (
      <SafeAreaView style={s.loading}>
        <Text role="status">리포트를 불러오는 중이에요.</Text>
      </SafeAreaView>
    );

  const { report, comment, invoice, teacherName } = state.data;
  const { stats } = report;
  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.page}>
        <Text role="heading" style={s.header}>
          학생 리포트
        </Text>
        <View style={s.band} />
        <View style={s.overview}>
          <Text role="heading" style={s.title}>
            {givenName(report.studentName)}의 {stats.completedCount}회차 수업을 모두 마무리했어요
          </Text>
          <Text style={s.text}>
            {formatPeriod(report.period.startDate, report.period.endDate, '~')} {teacherName} 선생님
          </Text>
          <View style={s.statsRow}>
            <Stats
              title="수업 현황"
              items={[
                ['수업', `${stats.completedCount}/${stats.targetCount}`],
                ['휴강', `${stats.canceledCount}회`],
              ]}
            />
            <Stats
              title="학습 현황"
              items={[
                ['숙제', stats.homeworkRate == null ? '-' : `${stats.homeworkRate}%`],
                [
                  '이해도',
                  report.understandingLevel
                    ? { HIGH: '상', MEDIUM: '중', LOW: '하' }[report.understandingLevel]
                    : '-',
                ],
              ]}
            />
          </View>
        </View>
        <View style={s.band} />
        <View style={s.sections}>
          <View style={s.section}>
            <Text role="heading" style={s.label}>
              진도
            </Text>
            <View style={s.card}>
              <ProgressRow book="교재" start="시작" end="완료" header />
              {report.progress.map((item, i) => (
                <ProgressRow
                  key={i}
                  book={item.textbookName}
                  start={item.startLabel}
                  end={item.endLabel}
                />
              ))}
              {!report.progress.length && <Text style={s.text}>기록된 진도가 없어요.</Text>}
            </View>
          </View>
          <View style={s.section}>
            <Text role="heading" style={s.label}>
              선생님 코멘트
            </Text>
            <View style={s.card}>
              <Text selectable style={s.comment}>
                {comment}
              </Text>
            </View>
          </View>
          <InvoiceSection
            key={`${linkToken}:${id}:${invoice.invoiceId}`}
            token={linkToken}
            invoice={invoice}
          />
          <NextLesson key={linkToken} token={linkToken} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Stats({ title, items }: { title: string; items: [string, string][] }) {
  return (
    <View style={s.statCard}>
      <Text style={s.statTitle}>{title}</Text>
      <View style={s.statRule} />
      <View style={s.statsRow}>
        {items.map(([label, value]) => (
          <View key={label} style={s.statItem}>
            <Text style={s.small}>{label}</Text>
            <Text style={s.statValue}>{value}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function ProgressRow({
  book,
  start,
  end,
  header = false,
}: {
  book: string;
  start: string;
  end: string;
  header?: boolean;
}) {
  return (
    <View style={[s.progressRow, !header && s.rule]}>
      <Text style={[s.strong, s.book]}>{book}</Text>
      <Text style={[s.text, s.position]}>{start}</Text>
      <Text style={[header ? s.text : s.brand, s.position]}>{end}</Text>
    </View>
  );
}

function InvoiceSection({ token, invoice }: { token: string; invoice: ParentReport['invoice'] }) {
  const id = String(invoice.invoiceId);
  const { state, retry } = useApiResource(
    useCallback((signal) => getParentInvoice(token, id, signal), [token, id]),
  );
  const submit = useSubmission();
  const [latest, setLatest] = useState<{ source: ParentInvoice; result: ParentInvoice } | null>(
    null,
  );
  const [notice, setNotice] = useState('');
  const source = state.status === 'ready' ? state.data : null;
  const current = source && latest?.source === source ? latest.result : source;
  const account = current && current.status !== 'CANCELED' ? current.account : null;
  const amount = current?.amount ?? invoice.amount;

  function confirm() {
    if (!source || !current || !mayRequestConfirmation(current)) return;
    setNotice('');
    void submit.run(
      async (signal) => {
        try {
          return await requestParentConfirmation(token, id, signal);
        } catch (error) {
          if (!signal.aborted) {
            try {
              const recovered = await getParentInvoice(token, id, signal);
              if (!signal.aborted) setLatest({ source, result: recovered });
              if (['CONFIRM_REQUESTED', 'PAID'].includes(recovered.status)) return recovered;
            } catch {
              /* 기존 오류 안내 유지 */
            }
            if (!signal.aborted) setNotice(apiMessage(error));
          }
          throw error;
        }
      },
      (result) => setLatest({ source, result }),
    );
  }

  return (
    <View style={s.section}>
      <View style={s.line}>
        <Text role="heading" style={s.label}>
          교육비 안내
        </Text>
        {account && (
          <Pressable
            role="button"
            style={s.copy}
            onPress={() =>
              void copyText(account.accountNumber)
                .then(() => setNotice('계좌번호를 복사했어요.'))
                .catch((error) => setNotice(apiMessage(error)))
            }
          >
            <Text style={s.brand}>계좌 복사</Text>
          </Pressable>
        )}
      </View>
      <View style={s.card}>
        <View style={s.total}>
          <Text style={s.strong}>총 교육비</Text>
          <Text style={s.statValue}>{formatWon(amount)}</Text>
        </View>
        <View style={[s.line, s.feeRow, s.rule]}>
          <Text style={s.text}>
            정산 단위({invoice.settlementSessionCnt}회,{' '}
            {invoice.paymentTiming === 'PREPAID' ? '선불' : '후불'})
          </Text>
          <Text style={s.text}>{formatWon(amount)}</Text>
        </View>
        {account && (
          <View style={[s.line, s.feeRow, s.rule]}>
            <Text style={s.text}>입금 계좌</Text>
            <Text selectable style={[s.text, s.account]}>
              {account.bankName} {account.accountNumber} {account.accountHolder}
            </Text>
          </View>
        )}
        {current && current.status !== 'CANCELED' && (
          <>
            <Text style={s.text}>입금 확인된 금액 {formatWon(current.paidAmount)}</Text>
            <Text style={s.text}>남은 금액 {formatWon(Math.max(0, current.balance))}</Text>
          </>
        )}
        {(current?.previousUnpaidAmount ?? invoice.previousUnpaidAmount ?? 0) > 0 && (
          <Text style={s.text}>
            지난 미납액 {formatWon(current?.previousUnpaidAmount ?? invoice.previousUnpaidAmount!)}
          </Text>
        )}
        {current?.adjustmentReason && (
          <Text style={s.text}>수정 사유: {current.adjustmentReason}</Text>
        )}
        {current && mayRequestConfirmation(current) && (
          <Text style={s.text}>
            실제 이체 후 눌러 주세요. 선생님이 통장을 확인하면 입금 완료로 바뀝니다.
          </Text>
        )}
        {current && mayRequestConfirmation(current) && (
          <ActionButton
            size="M"
            fullWidth
            label="입금했어요"
            loading={submit.pending}
            onPress={confirm}
          />
        )}
        {state.status === 'loading' && (
          <Text role="status" style={s.text}>
            입금 정보를 불러오는 중이에요.
          </Text>
        )}
        {state.status === 'error' && (
          <>
            <Text role="alert" style={s.text}>
              {state.message}
            </Text>
            <ActionButton
              label="입금 정보 다시 불러오기"
              fullWidth
              variant="text"
              onPress={retry}
            />
          </>
        )}
      </View>
      {current?.status === 'PAID' && (
        <Text role="status" style={s.paid}>
          ✓ 선생님이 입금을 확인했어요.
        </Text>
      )}
      {current?.status === 'CONFIRM_REQUESTED' && (
        <Text role="status" style={s.waiting}>
          선생님께 입금 확인을 요청했어요.
        </Text>
      )}
      {current?.status === 'CANCELED' && (
        <Text role="status" style={s.text}>
          취소된 교육비예요.
        </Text>
      )}
      {notice !== '' && (
        <Text role="status" style={s.text}>
          {notice}
        </Text>
      )}
    </View>
  );
}

function NextLesson({ token }: { token: string }) {
  const { state, retry } = useApiResource(
    useCallback((signal) => getParentTutoring(token, signal), [token]),
  );
  const [calendarOpen, setCalendarOpen] = useState(false);
  const loadCalendar = useCallback(
    (signal?: AbortSignal) => getParentCalendarSubscription(token, signal),
    [token],
  );
  const next =
    state.status === 'ready' && state.data.tutoringStatus === 'ACTIVE'
      ? state.data.upcoming.find((entry) => entry.type !== 'SHARED_EVENT' && entry.startTime)
      : undefined;
  const date = next ? new Date(`${next.date}T00:00:00+09:00`) : null;
  return (
    <View style={s.section}>
      <Text role="heading" style={s.label}>
        다음 수업
      </Text>
      <View style={[s.card, s.line]}>
        {next && date ? (
          <>
            <Text style={s.strong}>
              {date.toLocaleDateString('ko-KR', {
                timeZone: 'Asia/Seoul',
                month: 'long',
                day: 'numeric',
                weekday: 'short',
              })}{' '}
              {next.startTime?.slice(0, 5)}
            </Text>
            <ActionButton label="일정 추가" size="S" onPress={() => setCalendarOpen(true)} />
          </>
        ) : (
          <Text role="status" style={s.text}>
            {state.status === 'loading'
              ? '다음 수업을 불러오는 중이에요.'
              : state.status === 'error'
                ? '다음 수업을 불러오지 못했어요.'
                : '예정된 다음 수업이 없어요.'}
          </Text>
        )}
        {state.status === 'error' && (
          <ActionButton label="재시도" size="S" variant="text" onPress={retry} />
        )}
      </View>
      {calendarOpen && (
        <CalendarSubscriptionSheet
          loadSubscription={loadCalendar}
          onClose={() => setCalendarOpen(false)}
          onOpened={() => setCalendarOpen(false)}
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  loading: { flex: 1, padding: 24 },
  page: { maxWidth: 440, width: '100%', alignSelf: 'center', paddingBottom: 40 },
  header: {
    ...t.heading[1].bold,
    paddingHorizontal: 24,
    paddingVertical: 12,
    color: c.text.default.strong,
  },
  band: { height: 12, backgroundColor: c.surface.default },
  overview: { paddingHorizontal: 24, paddingTop: 16, paddingBottom: 20, gap: 8 },
  title: { ...t.heading[1].bold, color: c.text.default.normal },
  text: { ...t.body[4].medium, color: c.text.default.neutral },
  small: { ...t.caption[1].semiBold, lineHeight: 16, color: c.text.default.neutral },
  strong: { ...t.body[3].semiBold, color: c.text.default.strong },
  brand: { ...t.body[4].semiBold, color: c.text.brand.assistive },
  statsRow: { flexDirection: 'row', gap: 12 },
  statItem: { flex: 1, gap: 4 },
  statCard: {
    flex: 1,
    marginTop: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 4,
    backgroundColor: c.surface.focused,
    gap: 8,
  },
  statTitle: { ...t.body[5].semiBold, color: c.text.default.neutral },
  statRule: { height: 0.5, backgroundColor: c.border.focused },
  statValue: { ...t.body[1].bold, color: c.text.brand.assistive },
  sections: { paddingHorizontal: 24, paddingTop: 20, gap: 20 },
  section: { gap: 8 },
  label: { ...t.body[4].semiBold, paddingLeft: 8, color: c.text.default.neutral },
  card: {
    paddingHorizontal: 16,
    paddingVertical: 20,
    borderRadius: 8,
    backgroundColor: c.surface.subtle,
  },
  progressRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, gap: 8 },
  book: { flex: 1 },
  position: { width: 62, textAlign: 'right' },
  rule: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: c.border.default },
  comment: { ...t.body[4].medium, color: c.text.default.normal },
  line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  copy: { paddingHorizontal: 8, paddingVertical: 4 },
  total: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 16,
  },
  feeRow: { paddingVertical: 12 },
  account: { flex: 1, textAlign: 'right' },
  paid: {
    ...t.caption[1].medium,
    lineHeight: 16,
    padding: 10,
    borderRadius: 4,
    color: c.text.feedback.success,
    backgroundColor: c.surface.success,
  },
  waiting: { padding: 10, borderRadius: 4, color: '#005FC3', backgroundColor: '#EAF4FC' },
});

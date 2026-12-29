import { CalendarSubscriptionSheet } from '@/features/schedule/CalendarSubscriptionSheet';
import { getParentCalendarSubscription } from '@/apis/calendarSubscription';
import { Toast } from '@/components/Toast';
import { useCallback, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getParentTutoring } from '@/apis/parentTutoring';
import { useApiResource } from '@/hooks/useApiResource';
import { semantic } from '@/styles/colors';
import { typography } from '@/styles/typography';
import { HomeworkConsentCard } from './HomeworkConsentCard';
import { ParentLinkState } from './ParentLinkState';
import { publicStyles } from './PublicSections';
import { ParentLessonPlan } from './ParentLessonPlan';
import type { ParentTutoring } from './publicModel';
const days = ['월', '화', '수', '목', '금', '토', '일'];
const eventLabels: Record<string, string> = {
  EXAM: '시험',
  TEXTBOOK_FEE: '교재비',
  BIRTHDAY: '생일',
  CONSULT: '상담',
  ETC: '일정',
};
export function ParentTutoringLink() {
  const params = useLocalSearchParams<{ token?: string }>();
  const token = typeof params.token === 'string' ? params.token : '';
  return <Content key={token} token={token} />;
}
function Content({ token }: { token: string }) {
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [toast, setToast] = useState('');
  const hideToast = useCallback(() => setToast(''), []);
  const loadCalendar = useCallback(
    (signal?: AbortSignal) => getParentCalendarSubscription(token, signal),
    [token],
  );
  const { state, retry } = useApiResource(
    useCallback((signal) => getParentTutoring(token, signal), [token]),
  );
  if (state.status !== 'ready')
    return state.status === 'error' ? (
      <ParentLinkState message={state.message} onRetry={retry} />
    ) : (
      <SafeAreaView style={publicStyles.safe}>
        <Text style={publicStyles.text}>수업 안내를 불러오는 중이에요</Text>
      </SafeAreaView>
    );
  return (
    <SafeAreaView style={publicStyles.safe}>
      <ParentTutoringGuide
        data={state.data}
        token={token}
        onCalendar={() => setCalendarOpen(true)}
      />
      {calendarOpen && (
        <CalendarSubscriptionSheet
          loadSubscription={loadCalendar}
          onClose={() => setCalendarOpen(false)}
          onOpened={(provider) => {
            setCalendarOpen(false);
            setToast(`${provider} 캘린더 구독 링크를 열었어요`);
          }}
        />
      )}
      {!!toast && <Toast message={toast} onHide={hideToast} />}
    </SafeAreaView>
  );
}

/** 과외 안내 링크(2929:59138)용 데이터 기반 읽기 전용 화면. */
export function ParentTutoringGuide({
  data: d,
  token,
  onCalendar,
}: {
  data: ParentTutoring;
  token: string;
  onCalendar: () => void;
}) {
  const planBooks = new Set([d.plan?.textbooks.main, d.plan?.textbooks.sub].filter(Boolean));
  const extraBooks = d.info.textbooks.filter((book) => !planBooks.has(book.name));
  const lessons = d.upcoming.filter((v) => v.type !== 'SHARED_EVENT');
  const events = d.upcoming.filter((v) => v.type === 'SHARED_EVENT');
  return (
    <ScrollView contentContainerStyle={s.page}>
      <View style={s.header}>
        <Text role="heading" style={s.title}>
          {d.plan ? '수업 계획서' : '과외 안내'}
        </Text>
      </View>
      <View style={s.sections}>
        {d.tutoringStatus === 'ENDED' && (
          <Text role="status" style={s.info}>
            종료된 과외의 안내입니다.
          </Text>
        )}
        {d.plan && (
          <View style={s.plan}>
            <ParentLessonPlan plan={d.plan} books={d.info.textbooks} />
          </View>
        )}
        <InfoField title="수업 일정">
          {d.info.schedules.length ? (
            d.info.schedules.map((v, i) => (
              <Text key={i} style={s.value}>
                {days[v.dayOfWeek - 1]}요일 {v.startTime?.slice(0, 5)} ~ {v.endTime.slice(0, 5)}
              </Text>
            ))
          ) : (
            <Text style={s.value}>등록된 반복 일정이 없어요.</Text>
          )}
        </InfoField>
        {(planBooks.size === 0 || extraBooks.length > 0) && (
          <InfoField title={planBooks.size ? '추가 교재' : '교재'}>
            {extraBooks.length ? (
              extraBooks.map((v, i) => (
                <Text key={i} style={s.value}>
                  {v.name}
                </Text>
              ))
            ) : (
              <Text style={s.value}>등록된 교재가 없어요.</Text>
            )}
          </InfoField>
        )}
        <View style={s.settlement}>
          <InfoField title="정산방식">
            <Text style={s.value}>
              {d.info.settlementSessionCount}회차{' '}
              {d.info.paymentTiming === 'PREPAID' ? '선불' : '후불'}
            </Text>
          </InfoField>
          <View style={s.notice}>
            <Text style={s.info}>
              교육비와 입금 계좌는 별도로 받은 교육비 안내 링크에서 확인해주세요.
            </Text>
          </View>
        </View>
        <View style={s.upcoming}>
          <InfoField
            title="다가오는 수업"
            action={
              d.tutoringStatus === 'ACTIVE' ? (
                <Pressable
                  role="button"
                  accessibilityLabel="내 캘린더에 추가"
                  hitSlop={8}
                  onPress={onCalendar}
                  style={s.calendar}
                >
                  <Text style={s.link}>내 캘린더에 추가</Text>
                </Pressable>
              ) : null
            }
          >
            {lessons.length ? (
              lessons.map((v, i) => (
                <Text key={i} style={s.value}>
                  {v.date} {v.startTime?.slice(0, 5)}
                  {v.type === 'MAKEUP' ? ' · 보강' : ''}
                </Text>
              ))
            ) : (
              <Text style={s.value}>다가오는 수업이 없어요.</Text>
            )}
          </InfoField>
        </View>
        {!!events.length && (
          <InfoField title="공유 일정">
            {events.map((v, i) => (
              <Text key={i} style={s.value}>
                {v.date} · {eventLabels[v.category ?? ''] ?? '일정'}
              </Text>
            ))}
          </InfoField>
        )}
        {d.homeworkConsent.visible && (
          <HomeworkConsentCard token={token} consent={d.homeworkConsent} />
        )}
      </View>
    </ScrollView>
  );
}
function InfoField({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <View style={s.field}>
      <View style={s.fieldHeader}>
        <Text role="heading" style={s.label}>
          {title}
        </Text>
        {action}
      </View>
      <View style={s.card}>{children}</View>
    </View>
  );
}
const s = StyleSheet.create({
  page: { width: '100%', maxWidth: 440, alignSelf: 'center', paddingBottom: 40 },
  header: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 12 },
  title: { ...typography.heading[1].bold, color: semantic.text.default.strong },
  sections: { paddingHorizontal: 24, paddingTop: 12, gap: 4 },
  plan: { gap: 20, paddingBottom: 12 },
  field: { gap: 0 },
  fieldHeader: {
    paddingHorizontal: 8,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  label: { ...typography.body[4].semiBold, color: semantic.text.default.neutral, flexShrink: 1 },
  value: { ...typography.body[5].medium, color: semantic.text.default.normal },
  card: {
    padding: 16,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: semantic.border.default,
    backgroundColor: semantic.surface.subtle,
    gap: 4,
  },
  settlement: { gap: 8 },
  notice: {
    backgroundColor: semantic.surface.focused,
    borderRadius: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  info: { ...typography.caption[1].medium, lineHeight: 16, color: semantic.text.brand.assistive },
  upcoming: { paddingTop: 12 },
  calendar: { minHeight: 24, paddingHorizontal: 12, justifyContent: 'center' },
  link: { ...typography.body[3].semiBold, color: semantic.action.default, textAlign: 'right' },
});

import { CalendarSubscriptionSheet } from '@/features/schedule/CalendarSubscriptionSheet';
import { getParentCalendarSubscription } from '@/apis/calendarSubscription';
import { ActionButton } from '@/components/ActionButton';
import { Toast } from '@/components/Toast';
import { useCallback, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getParentTutoring } from '@/apis/parentTutoring';
import { useApiResource } from '@/hooks/useApiResource';
import { HomeworkConsentCard } from './HomeworkConsentCard';
import { ParentLinkState } from './ParentLinkState';
import { publicStyles as s } from './PublicSections';
import { ParentLessonPlan } from './ParentLessonPlan';
const days = ['월', '화', '수', '목', '금', '토', '일'];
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
      <SafeAreaView style={s.safe}>
        <Text style={s.text}>수업 안내를 불러오는 중이에요</Text>
      </SafeAreaView>
    );
  const d = state.data;
  const planBooks = new Set([d.plan?.textbooks.main, d.plan?.textbooks.sub].filter(Boolean));
  const extraBooks = d.info.textbooks.filter((book) => !planBooks.has(book.name));
  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.content}>
        <Text role="heading" style={s.title}>
          {d.plan ? '수업 계획서' : '과외 안내'}
        </Text>
        {!d.plan && (
          <View style={s.card}>
            <Text style={s.heading}>{d.header.studentName} 학생</Text>
            <Text style={s.text}>
              {d.header.teacherName} 선생님 · {d.header.subjects}
            </Text>
          </View>
        )}
        {d.tutoringStatus === 'ENDED' && <Text style={s.note}>종료된 과외의 안내입니다.</Text>}
        {d.plan && <ParentLessonPlan plan={d.plan} books={d.info.textbooks} />}
        <Text role="heading" style={s.heading}>
          수업 일정
        </Text>
        <View style={s.card}>
          {d.info.schedules.length ? (
            d.info.schedules.map((v, i) => (
              <Text key={i} style={s.text}>
                {days[v.dayOfWeek - 1]}요일 {v.startTime?.slice(0, 5)} ~ {v.endTime.slice(0, 5)}
              </Text>
            ))
          ) : (
            <Text style={s.text}>등록된 반복 일정이 없어요.</Text>
          )}
        </View>
        {(planBooks.size === 0 || extraBooks.length > 0) && (
          <>
            <Text role="heading" style={s.heading}>
              {planBooks.size ? '추가 교재' : '교재'}
            </Text>
            <View style={s.card}>
              {extraBooks.length ? (
                extraBooks.map((v, i) => (
                  <Text key={i} style={s.text}>
                    {v.name}
                  </Text>
                ))
              ) : (
                <Text style={s.text}>등록된 교재가 없어요.</Text>
              )}
            </View>
          </>
        )}
        <Text role="heading" style={s.heading}>
          정산 방식
        </Text>
        <View style={s.card}>
          <Text style={s.text}>
            {d.info.settlementSessionCount}회차 ·{' '}
            {d.info.paymentTiming === 'PREPAID' ? '선불' : '후불'}
          </Text>
          <Text style={s.text}>
            교육비와 입금 계좌는 별도로 받은 교육비 안내 링크에서 확인해 주세요.
          </Text>
        </View>
        <Text role="heading" style={s.heading}>
          다가오는 수업
        </Text>
        <View style={s.card}>
          {d.upcoming.some((v) => v.type !== 'SHARED_EVENT') ? (
            d.upcoming
              .filter((v) => v.type !== 'SHARED_EVENT')
              .map((v, i) => (
                <Text key={i} style={s.text}>
                  {v.date} {v.startTime?.slice(0, 5)}
                  {v.type === 'MAKEUP'
                    ? ' · 보강'
                    : v.type === 'SHARED_EVENT'
                      ? ` · ${{ EXAM: '시험', TEXTBOOK_FEE: '교재비', BIRTHDAY: '생일', CONSULT: '상담', ETC: '일정' }[v.category ?? ''] ?? '공유 일정'}`
                      : ''}
                </Text>
              ))
          ) : (
            <Text style={s.text}>다가오는 수업이 없어요.</Text>
          )}
        </View>
        {d.upcoming.some((v) => v.type === 'SHARED_EVENT') && (
          <>
            <Text role="heading" style={s.heading}>
              공유 일정
            </Text>
            <View style={s.card}>
              {d.upcoming
                .filter((v) => v.type === 'SHARED_EVENT')
                .map((v, i) => (
                  <Text key={i} style={s.text}>
                    {v.date} ·{' '}
                    {(
                      {
                        EXAM: '시험',
                        TEXTBOOK_FEE: '교재비',
                        BIRTHDAY: '생일',
                        CONSULT: '상담',
                        ETC: '일정',
                      } as Record<string, string>
                    )[v.category ?? ''] ?? '일정'}
                  </Text>
                ))}
            </View>
          </>
        )}
        {d.tutoringStatus === 'ACTIVE' && (
          <ActionButton label="내 캘린더에 추가" onPress={() => setCalendarOpen(true)} />
        )}
        {d.homeworkConsent.visible && (
          <HomeworkConsentCard token={token} consent={d.homeworkConsent} />
        )}
      </ScrollView>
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

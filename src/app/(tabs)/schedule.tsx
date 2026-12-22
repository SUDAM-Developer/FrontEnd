import { saveEvent, deleteEvent } from '@/apis/events';
import { LiveTimeChange } from '@/features/lesson-api/LiveTimeChange';
import { LiveMakeup } from '@/features/lesson-api/LiveMakeup';
import { lessonRef } from '@/features/lesson-api/model';
import type { ScheduleLesson } from '@/apis/schedules';
import { useCallback, useState } from 'react';
import { Tabs, useRouter } from 'expo-router';
import { Modal, Text, View } from 'react-native';
import { ActionButton } from '@/components/ActionButton';
import { getMonthlySchedule, getDailySchedule } from '@/apis/schedules';
import { useApiResource } from '@/hooks/useApiResource';
import { makeupResendAction } from '@/features/schedule/makeupAction';
import { ScheduleScreen } from '@/features/schedule/ScheduleScreen';
import { todayInSeoul, moveMonth } from '@/features/schedule/dates';
export default function Screen() {
  const router = useRouter();
  const [adjusting, setAdjusting] = useState<ScheduleLesson | null>(null);
  const [adjustMode, setAdjustMode] = useState<'choose' | 'makeup' | 'time'>('choose');
  const [month, setMonth] = useState(() => todayInSeoul().slice(0, 7));
  const [date, setDate] = useState(todayInSeoul);
  const [notice, setNotice] = useState<string | null>(null);
  const monthly = useApiResource(
    useCallback((signal) => getMonthlySchedule(month, signal), [month]),
    { keepData: true },
  );
  const daily = useApiResource(
    useCallback((signal) => getDailySchedule(date, signal), [date]),
    { keepData: true },
  );
  const resend = adjusting ? makeupResendAction(adjusting) : null;
  return (
    <>
      <Tabs.Screen options={{ headerShown: false }} />
      <ScheduleScreen
        month={month}
        selectedDate={date}
        monthly={monthly.state}
        daily={daily.state}
        onRetryMonth={monthly.retry}
        onRetryDay={daily.retry}
        onDate={setDate}
        onMonth={(delta) => {
          const next = moveMonth(month, delta);
          if (Number(next.slice(0, 4)) < 1900 || Number(next.slice(0, 4)) > 2100) return;
          setMonth(next);
          const today = todayInSeoul();
          setDate(today.startsWith(next) ? today : `${next}-01`);
        }}
        onSaveEvent={async (value, signal) => {
          await saveEvent(value, signal);
        }}
        onUpdateEvent={async (id, value, signal) => {
          await saveEvent(value, signal, id);
        }}
        onDeleteEvent={async (id, signal) => {
          await deleteEvent(id, signal);
        }}
        onEventSaved={(value) => {
          setMonth(value.date.slice(0, 7));
          setDate(value.date);
          monthly.retry();
          daily.retry();
        }}
        onRecord={(lesson) => {
          try {
            const ref = lessonRef(lesson);
            router.push({
              pathname: lesson.hasRecord ? '/session-record-edit' : '/session-record',
              params: {
                tutoringId: String(lesson.tutoringId),
                ...Object.fromEntries(Object.entries(ref).map(([k, v]) => [k, String(v)])),
              },
            });
          } catch {
            setNotice('수업 정보를 확인할 수 없어요. 다시 조회해 주세요.');
          }
        }}
        onAdjust={(lesson) => {
          try {
            lessonRef(lesson);
            setAdjustMode(makeupResendAction(lesson) === null ? 'choose' : 'makeup');
            setAdjusting(lesson);
          } catch {
            setNotice('수업 정보를 확인할 수 없어요. 다시 조회해 주세요.');
          }
        }}
      />
      {adjusting && (
        <Modal
          transparent
          visible
          animationType="slide"
          onRequestClose={() => {
            if (adjustMode !== 'time') {
              setAdjusting(null);
              if (adjustMode === 'makeup') daily.retry();
            }
          }}
        >
          <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: '#0006' }}>
            {adjustMode === 'choose' ? (
              <View
                style={{
                  width: '100%',
                  maxWidth: 440,
                  alignSelf: 'center',
                  padding: 24,
                  backgroundColor: '#fff',
                  borderTopLeftRadius: 16,
                  borderTopRightRadius: 16,
                  gap: 16,
                }}
              >
                <Text role="heading">수업 조율</Text>
                <Text>
                  {adjusting.studentName} · {adjusting.date} {adjusting.startTime}
                </Text>
                {adjusting.status === 'SCHEDULED' && !adjusting.hasRecord && (
                  <ActionButton label="수업 시간 변경" onPress={() => setAdjustMode('time')} />
                )}
                <ActionButton
                  label="휴강·보강 조율"
                  variant="secondary"
                  onPress={() => setAdjustMode('makeup')}
                />
                <ActionButton
                  label="조율 닫기"
                  variant="secondary"
                  onPress={() => setAdjusting(null)}
                />
              </View>
            ) : adjustMode === 'time' ? (
              <LiveTimeChange
                tutoringId={adjusting.tutoringId}
                reference={lessonRef(adjusting)}
                studentName={adjusting.studentName}
                onClose={() => {
                  setAdjusting(null);
                  daily.retry();
                  monthly.retry();
                }}
              />
            ) : (
              <LiveMakeup
                resendRequestId={resend?.id}
                shareOnly={resend?.shareOnly}
                tutoringId={adjusting.tutoringId}
                reference={lessonRef(adjusting)}
                studentName={adjusting.studentName}
                date={adjusting.date}
                time={adjusting.startTime}
                onClose={() => {
                  setAdjusting(null);
                  daily.retry();
                  monthly.retry();
                }}
              />
            )}
          </View>
        </Modal>
      )}
      {notice && (
        <Modal
          transparent
          animationType="fade"
          onRequestClose={() => {
            setNotice(null);
          }}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: '#0006',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 24,
            }}
          >
            <View
              style={{
                backgroundColor: '#fff',
                padding: 24,
                borderRadius: 12,
                gap: 16,
                width: '100%',
                maxWidth: 342,
              }}
            >
              <Text>{notice ?? '캘린더를 내보내지 못했어요. 다시 시도해 주세요.'}</Text>
              <ActionButton
                label="확인"
                onPress={() => {
                  setNotice(null);
                }}
              />
            </View>
          </View>
        </Modal>
      )}
    </>
  );
}

import { saveEvent, deleteEvent } from '@/apis/events';
import { LiveTimeChange } from '@/features/lesson-api/LiveTimeChange';
import { LiveMakeup } from '@/features/lesson-api/LiveMakeup';
import { LessonAdjustSheet } from '@/features/schedule/LessonAdjustSheet';
import { lessonRef } from '@/features/lesson-api/model';
import type { ScheduleLesson } from '@/apis/schedules';
import { useCallback, useState } from 'react';
import { Tabs, useRouter } from 'expo-router';
import { Modal, Text, View } from 'react-native';
import { ActionButton } from '@/components/ActionButton';
import { Toast } from '@/components/Toast';
import { getMonthlySchedule, getDailySchedule } from '@/apis/schedules';
import { useApiResource } from '@/hooks/useApiResource';
import { makeupResendAction, makeupTapAction } from '@/features/schedule/makeupAction';
import { ScheduleScreen } from '@/features/schedule/ScheduleScreen';
import { todayInSeoul, moveMonth } from '@/features/schedule/dates';
export default function Screen() {
  const router = useRouter();
  const [adjusting, setAdjusting] = useState<ScheduleLesson | null>(null);
  const [adjustMode, setAdjustMode] = useState<'choose' | 'makeup' | 'time'>('choose');
  const [month, setMonth] = useState(() => todayInSeoul().slice(0, 7));
  const [date, setDate] = useState(todayInSeoul);
  const [notice, setNotice] = useState<string | null>(null);
  const [toast, setToast] = useState('');
  const hideToast = useCallback(() => setToast(''), []);
  const monthly = useApiResource(
    useCallback((signal) => getMonthlySchedule(month, signal), [month]),
    { keepData: true },
  );
  const daily = useApiResource(
    useCallback((signal) => getDailySchedule(date, signal), [date]),
    { keepData: true },
  );
  const resend = adjusting ? (makeupResendAction(adjusting) ?? makeupTapAction(adjusting)) : null;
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
            setAdjustMode(
              lesson.status === 'CANCELED' || makeupResendAction(lesson) ? 'makeup' : 'choose',
            );
            setAdjusting(lesson);
          } catch {
            setNotice('수업 정보를 확인할 수 없어요. 다시 조회해 주세요.');
          }
        }}
      />
      {adjusting && adjustMode === 'choose' && (
        <LessonAdjustSheet
          studentName={adjusting.studentName}
          date={adjusting.date}
          canChangeTime={adjusting.status === 'SCHEDULED' && !adjusting.hasRecord}
          onMakeup={() => setAdjustMode('makeup')}
          onChangeTime={() => setAdjustMode('time')}
          onClose={() => setAdjusting(null)}
        />
      )}
      {adjusting && adjustMode === 'time' && (
        <LiveTimeChange
          tutoringId={adjusting.tutoringId}
          reference={lessonRef(adjusting)}
          studentName={adjusting.studentName}
          onClose={() => {
            setAdjusting(null);
            daily.retry();
            monthly.retry();
          }}
          onApplied={() => {
            setAdjusting(null);
            setToast('수업 시간을 바꿨어요 · 학부모님께 알렸어요');
            daily.retry();
            monthly.retry();
          }}
        />
      )}
      {toast && <Toast message={toast} onHide={hideToast} />}
      {adjusting && adjustMode === 'makeup' && (
        <Modal
          transparent
          visible
          animationType="slide"
          onRequestClose={() => {
            setAdjusting(null);
            daily.retry();
          }}
        >
          <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: '#0006' }}>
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

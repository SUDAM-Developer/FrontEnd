import { useCallback, useState } from 'react';
import { Tabs } from 'expo-router';
import { Modal, Text, View } from 'react-native';
import { ActionButton } from '@/components/ActionButton';
import { getMonthlySchedule, getDailySchedule } from '@/apis/schedules';
import { useApiResource } from '@/hooks/useApiResource';
import { ScheduleScreen } from '@/features/schedule/ScheduleScreen';
import { todayInSeoul, moveMonth } from '@/features/schedule/dates';
import { calendarFile } from '@/features/schedule/calendarExport';
import { downloadCalendar } from '@/features/schedule/downloadCalendar';
import { useSubmission } from '@/features/session-record/useSubmission';
export default function Screen() {
  const [month, setMonth] = useState(() => todayInSeoul().slice(0, 7));
  const [date, setDate] = useState(todayInSeoul);
  const [notice, setNotice] = useState<string | null>(null);
  const monthly = useApiResource(
    useCallback((signal) => getMonthlySchedule(month, signal), [month]),
  );
  const daily = useApiResource(useCallback((signal) => getDailySchedule(date, signal), [date]));
  const exporting = useSubmission();
  async function exportMonth() {
    if (monthly.state.status !== 'ready' || exporting.pending) return;
    const days = monthly.state.data.days.filter((day) => day.lessonCount > 0);
    if (days.length === 0) {
      setNotice('이 달에는 내보낼 수업이 없어요.');
      return;
    }
    await exporting.run(
      async (signal) => {
        const values = await Promise.all(days.map((day) => getDailySchedule(day.date, signal)));
        return calendarFile(values.flatMap((value) => value.sessions));
      },
      (content) => {
        downloadCalendar(content, `sudam-${month}.ics`);
        setNotice('캘린더 파일을 내려받았어요. 캘린더 앱에서 파일을 열어 추가해 주세요.');
      },
    );
  }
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
        exportPending={exporting.pending}
        onExport={exportMonth}
        onRecord={(lesson) =>
          setNotice(
            `${lesson.studentName} 학생의 수업 기록 화면에 필요한 교재 정보 연결을 준비 중이에요.`,
          )
        }
        onAdjust={(lesson) =>
          setNotice(`${lesson.studentName} 학생의 휴강·보강 저장 기능을 준비 중이에요.`)
        }
      />
      {(notice || exporting.error) && (
        <Modal
          transparent
          animationType="fade"
          onRequestClose={() => {
            setNotice(null);
            exporting.clearError();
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
                  exporting.clearError();
                }}
              />
            </View>
          </View>
        </Modal>
      )}
    </>
  );
}

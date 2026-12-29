import { categoryCodes } from './eventModel';
import { useRef, useState } from 'react';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { Modal, Text, View } from 'react-native';
import { CAN_PREVIEW } from '@/config/review';
import { ActionButton } from '@/components/ActionButton';
import type { DailySchedule, MonthlySchedule, ScheduleLesson } from '@/apis/schedules';
import { ScheduleScreen } from './ScheduleScreen';
import { dateLabel, moveMonth } from './dates';
import { LessonAdjustSheet } from './LessonAdjustSheet';
import { coordinationBlockReasons } from './coordinationModel';
import { MakeupSheet } from '@/features/makeup/MakeupSheet';
import { createPreviewActions } from '@/features/makeup/previewActions';
import type { ScheduleEventInput } from './AddScheduleSheet';
const students = [
  { tutoringId: 1, studentName: '윤서아' },
  { tutoringId: 2, studentName: '이도윤' },
  { tutoringId: 3, studentName: '박지후' },
];
const baseLesson: ScheduleLesson = {
  sessionId: null,
  scheduleId: 1,
  originalDate: '2026-10-14',
  date: '2026-10-14',
  startTime: '18:00',
  endTime: '19:30',
  tutoringId: 1,
  studentName: '윤서아',
  subjectName: '영어',
  sessionType: 'REGULAR',
  status: 'SCHEDULED',
  hasRecord: false,
  timeChanged: true,
  pendingTimeChange: false,
  cancelReason: null,
  makeup: null,
  cycle: {
    cycleNo: 1,
    noInCycle: 4,
    recognizedCount: 3,
    settlementSessionCount: 8,
    startsNewCycle: false,
    isPredicted: true,
  },
  action: 'RECORD',
};
const lessons: ScheduleLesson[] = [
  baseLesson,
  {
    ...baseLesson,
    sessionId: 2,
    scheduleId: 2,
    tutoringId: 2,
    studentName: '이도윤',
    hasRecord: true,
    status: 'COMPLETED',
    timeChanged: false,
    action: 'NONE',
    cycle: { ...baseLesson.cycle, noInCycle: 3, recognizedCount: 3, settlementSessionCount: 4 },
  },
];
const upcoming: ScheduleLesson[] = ['2026-10-16', '2026-10-17', '2026-10-21'].map((date, i) => ({
  ...baseLesson,
  scheduleId: i + 10,
  date,
  originalDate: date,
  tutoringId: i === 1 ? 3 : 1,
  studentName: i === 1 ? '박지후' : '윤서아',
  startTime: i === 1 ? '17:00' : '18:00',
  action: 'ADJUST',
  timeChanged: false,
  cycle: { ...baseLesson.cycle, noInCycle: i + 5 },
}));
export function SchedulePreview() {
  const { links, scenario } = useLocalSearchParams<{ links?: string; scenario?: string }>();
  const [month, setMonth] = useState('2026-10');
  const [date, setDate] = useState('2026-10-14');
  const [events, setEvents] = useState<ScheduleEventInput[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const attempts = useRef(0);
  const [adjusting, setAdjusting] = useState<ScheduleLesson | null>(null);
  const [adjustMode, setAdjustMode] = useState<'choose' | 'makeup' | 'time'>('choose');
  const [actions] = useState(() => createPreviewActions());
  const reasons = coordinationBlockReasons({
    parentAccepted: links !== 'no' && links !== 'pending',
    hasRecipient: links !== 'no',
    canChangeTime: true,
  });
  if (!CAN_PREVIEW) return <Redirect href="/schedule" />;
  const empty = scenario === 'empty';
  const monthly: MonthlySchedule = {
    yearMonth: month,
    today: '2026-10-14',
    students: empty ? [] : students,
    days:
      month === '2026-10' && !empty
        ? Array.from({ length: 31 }, (_, i) => i + 1)
            .filter((day) => day % 3 !== 1 || day === 14)
            .map((day) => ({
              date: `2026-10-${String(day).padStart(2, '0')}`,
              lessons: [
                { tutoringId: (day % 3) + 1, canceled: day === 23, makeup: day === 28 },
                ...(day === 14 ? [{ tutoringId: 2, canceled: false, makeup: false }] : []),
              ],
              lessonCount: day === 14 ? 2 : 1,
              eventCategories: events
                .filter((event) => event.date === `2026-10-${String(day).padStart(2, '0')}`)
                .map((event) => event.category),
            }))
        : [],
  };
  for (const event of events.filter((item) => item.date.startsWith(month))) {
    if (!monthly.days.some((day) => day.date === event.date))
      monthly.days.push({
        date: event.date,
        lessons: [],
        lessonCount: 0,
        eventCategories: [event.category],
      });
  }
  const daily: DailySchedule = {
    date,
    isToday: date === '2026-10-14',
    events: [
      ...(!empty && date === '2026-10-14'
        ? [
            {
              eventId: 1,
              category: 'TEXTBOOK_FEE' as const,
              categoryName: '교재비',
              tutoringId: null,
              studentName: null,
              date,
              memo: '교재 2권',
              shareWithParent: false,
            },
          ]
        : []),
      ...events
        .filter((event) => event.date === date)
        .map((event, index) => ({
          eventId: index + 2,
          ...event,
          category: categoryCodes[event.category as keyof typeof categoryCodes],
          categoryName:
            event.category === '기타' && event.categoryOther?.trim()
              ? event.categoryOther.trim()
              : event.category,
          shareWithParent: event.visibleToParent,
          studentName:
            students.find((student) => student.tutoringId === event.tutoringId)?.studentName ??
            null,
        })),
    ],
    sessions: !empty && date === '2026-10-14' ? lessons : [],
    upcoming: !empty && date === '2026-10-14' ? upcoming : [],
  };
  return (
    <View style={{ flex: 1 }}>
      <Text style={{ padding: 8, textAlign: 'center', backgroundColor: '#FFF4DE', fontSize: 12 }}>
        일정 화면 미리보기 · 실제 데이터가 아닙니다
      </Text>
      <ScheduleScreen
        month={month}
        selectedDate={date}
        monthly={{ status: 'ready', data: monthly }}
        daily={{ status: 'ready', data: daily }}
        students={(empty ? [] : students).map((student) => ({
          ...student,
          hasParentLink: links !== 'no',
          parentAccepted: links !== 'no' && links !== 'pending',
        }))}
        onMonth={(delta) => {
          const next = moveMonth(month, delta);
          setMonth(next);
          setDate(`${next}-01`);
        }}
        onDate={setDate}
        onRetryMonth={() => {}}
        onRetryDay={() => {}}
        onRecord={(lesson) =>
          setNotice(`${lesson.studentName} 수업 기록 화면으로 연결할 자리예요.`)
        }
        onAdjust={(lesson) => {
          setAdjusting(lesson);
          setAdjustMode('choose');
        }}
        onSaveEvent={async (_value, signal) => {
          const attempt = ++attempts.current;
          await new Promise<void>((resolve, reject) => {
            const timer = setTimeout(resolve, scenario === 'loading' ? 1500 : 150);
            signal.addEventListener(
              'abort',
              () => {
                clearTimeout(timer);
                reject(new Error('취소됨'));
              },
              { once: true },
            );
          });
          if (scenario === 'error' && attempt === 1) throw new Error('미리보기 저장 실패');
        }}
        onEventSaved={(value) => {
          setEvents((current) => [...current, value]);
          setDate(value.date);
          setMonth(value.date.slice(0, 7));
        }}
      />
      {adjusting && adjustMode === 'choose' && (
        <LessonAdjustSheet
          studentName={adjusting.studentName}
          date={adjusting.date}
          makeupBlockedReason={reasons.makeup}
          timeBlockedReason={reasons.time}
          onMakeup={() => setAdjustMode('makeup')}
          onChangeTime={() => setAdjustMode('time')}
          onClose={() => setAdjusting(null)}
        />
      )}
      {adjusting && adjustMode !== 'choose' && (
        <MakeupSheet
          lesson={{
            id: 'preview-lesson',
            studentName: adjusting.studentName,
            date: adjusting.date,
            dateLabel: dateLabel(adjusting.date),
            time: adjusting.startTime,
            parentConsented: true,
            alreadyCancelled: adjustMode === 'makeup',
          }}
          actions={actions}
          initialStep={adjustMode === 'makeup' ? 'candidates' : 'reschedule'}
          onClose={() => setAdjusting(null)}
        />
      )}
      {notice && (
        <Modal transparent animationType="fade" onRequestClose={() => setNotice(null)}>
          <View
            style={{
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: '#0006',
              padding: 24,
            }}
          >
            <View
              style={{
                padding: 24,
                gap: 16,
                backgroundColor: '#fff',
                width: '100%',
                borderRadius: 12,
              }}
            >
              <Text>{notice}</Text>
              <ActionButton label="확인" onPress={() => setNotice(null)} />
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}

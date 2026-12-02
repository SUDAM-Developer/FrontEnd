import { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CalendarIcon } from '@/components/CalendarIcon';
import { ActionButton } from '@/components/ActionButton';
import { ScheduleListCard } from '@/components/ScheduleListCard';
import type { DailySchedule, MonthlySchedule, ScheduleLesson } from '@/apis/schedules';
import type { Resource } from '@/hooks/useApiResource';
import { MonthCalendar } from './MonthCalendar';
import { AddScheduleSheet } from './AddScheduleSheet';
import type { EventStudent, ScheduleEventInput } from './AddScheduleSheet';
import { dateLabel, studentColors } from './dates';
import { s } from './styles';
type Props = {
  month: string;
  selectedDate: string;
  monthly: Resource<MonthlySchedule>;
  daily: Resource<DailySchedule>;
  onMonth: (delta: number) => void;
  onDate: (date: string) => void;
  onRetryMonth: () => void;
  onRetryDay: () => void;
  onExport: () => Promise<void>;
  exportPending?: boolean;
  onRecord: (lesson: ScheduleLesson) => void;
  onAdjust: (lesson: ScheduleLesson) => void;
  students?: EventStudent[];
  onSaveEvent?: (value: ScheduleEventInput, signal: AbortSignal) => Promise<void>;
  onEventSaved?: (value: ScheduleEventInput) => void;
};
export function ScheduleScreen({
  month,
  selectedDate,
  monthly,
  daily,
  onMonth,
  onDate,
  onRetryMonth,
  onRetryDay,
  onExport,
  exportPending = false,
  onRecord,
  onAdjust,
  students,
  onSaveEvent,
  onEventSaved,
}: Props) {
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const entries = students ?? (monthly.status === 'ready' ? monthly.data.students : []);
  const colorFor = (id: number) =>
    studentColors[
      Math.max(
        0,
        entries.findIndex((item) => item.tutoringId === id),
      ) % studentColors.length
    ];
  function card(lesson: ScheduleLesson, upcoming = false, index = 0) {
    const finished = lesson.hasRecord || lesson.status === 'COMPLETED';
    const cycle = lesson.cycle;
    const details = [
      cycle.startsNewCycle
        ? `새 사이클 ${cycle.noInCycle ?? '-'}회차`
        : `${cycle.noInCycle ?? '-'}/${cycle.settlementSessionCount}회차`,
      lesson.timeChanged ? '시간 변경' : null,
      lesson.sessionType === 'MAKEUP' ? '보강' : null,
      lesson.status === 'CANCELED' ? '휴강' : null,
    ]
      .filter(Boolean)
      .join(' · ');
    return (
      <ScheduleListCard
        key={`${lesson.sessionId ?? lesson.scheduleId}-${lesson.originalDate}-${index}`}
        type={upcoming ? 'reschedule' : 'class'}
        title={`${lesson.studentName}${upcoming && lesson.subjectName ? ` ${lesson.subjectName}` : ''}`}
        timeLabel={lesson.startTime}
        detail={details}
        dateLabel={dateLabel(lesson.date, true)}
        markerColor={lesson.status === 'CANCELED' ? '#B5B9C0' : colorFor(lesson.tutoringId)}
        canceled={lesson.status === 'CANCELED'}
        actionLabel={lesson.action === 'ADJUST' ? '조율하기' : '기록하기'}
        finished={finished}
        showAction={finished || lesson.action === 'RECORD' || lesson.action === 'ADJUST'}
        onAction={
          lesson.action === 'RECORD'
            ? () => onRecord(lesson)
            : lesson.action === 'ADJUST'
              ? () => onAdjust(lesson)
              : undefined
        }
      />
    );
  }
  const [year, number] = month.split('-');
  return (
    <SafeAreaView edges={['top']} style={s.safe}>
      <View style={s.header}>
        <Text role="heading" style={s.title}>
          일정
        </Text>
        <Pressable
          role="button"
          accessibilityLabel="일정 추가"
          onPress={() => setAdding(true)}
          style={s.add}
        >
          <Text style={s.plus}>＋</Text>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <View>
          <View style={s.month}>
            <Pressable
              role="button"
              accessibilityLabel="이전 달"
              onPress={() => onMonth(-1)}
              style={s.monthButton}
            >
              <Text style={s.arrow}>‹</Text>
            </Pressable>
            <Text role="heading" style={s.monthText}>
              {year}년 {Number(number)}월
            </Text>
            <Pressable
              role="button"
              accessibilityLabel="다음 달"
              onPress={() => onMonth(1)}
              style={s.monthButton}
            >
              <Text style={s.arrow}>›</Text>
            </Pressable>
          </View>
          {monthly.status === 'error' ? (
            <State message={monthly.message} onRetry={onRetryMonth} />
          ) : monthly.status === 'loading' ? (
            <Text role="status" style={[s.empty, { minHeight: 294 }]}>
              달력을 불러오는 중이에요
            </Text>
          ) : (
            <MonthCalendar
              month={month}
              selectedDate={selectedDate}
              data={monthly.data}
              colorFor={colorFor}
              onSelect={onDate}
            />
          )}
        </View>
        <View style={s.legendRow}>
          <View style={s.legend}>
            {entries.map((item) => (
              <View key={item.tutoringId} style={s.legendItem}>
                <View
                  style={[
                    s.dot,
                    { width: 7, height: 7, backgroundColor: colorFor(item.tutoringId) },
                  ]}
                />
                <Text style={s.legendText}>{item.studentName}</Text>
              </View>
            ))}
            <View style={s.legendItem}>
              <View style={[s.dot, { width: 7, height: 7, backgroundColor: '#B5B9C0' }]} />
              <Text style={s.legendText}>휴강</Text>
            </View>
            <View style={s.legendItem}>
              <View style={s.square} />
              <Text style={s.legendText}>일정</Text>
            </View>
          </View>
          <Pressable
            role="button"
            accessibilityLabel="내 캘린더에 추가"
            disabled={exportPending || monthly.status !== 'ready'}
            onPress={() =>
              void onExport().catch((error) =>
                setNotice(error instanceof Error ? error.message : '캘린더를 내보내지 못했어요.'),
              )
            }
            style={s.export}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <CalendarIcon />
              <Text style={s.exportText}>{exportPending ? '준비 중…' : '내 캘린더에 추가'}</Text>
            </View>
          </Pressable>
        </View>
        <Text style={s.hint}>시험·생일 같은 일정은 + 버튼으로 추가해요</Text>
        <View>
          <Text role="heading" style={s.sectionLabel}>
            {dateLabel(selectedDate)}
            {daily.status === 'ready' && daily.data.isToday ? ' · 오늘' : ''}
          </Text>
          {daily.status === 'error' ? (
            <State message={daily.message} onRetry={onRetryDay} />
          ) : daily.status === 'loading' ? (
            <Text role="status" style={s.empty}>
              일정을 불러오는 중이에요
            </Text>
          ) : (
            <View style={s.list}>
              {daily.data.events.map((raw, index) => {
                if (!raw || typeof raw !== 'object')
                  return (
                    <Text key={index} style={s.empty}>
                      일정 정보를 확인할 수 없어요.
                    </Text>
                  );
                const item = raw as Record<string, unknown>;
                if (typeof item.category !== 'string')
                  return (
                    <Text key={index} style={s.empty}>
                      일정 표시 형식의 연결을 준비 중이에요.
                    </Text>
                  );
                return (
                  <ScheduleListCard
                    key={`event-${index}`}
                    type="schedule"
                    title={`${item.category}${typeof item.studentName === 'string' ? ` ${item.studentName}` : ''}`}
                    timeLabel="종일"
                    detail={typeof item.memo === 'string' && item.memo ? item.memo : '메모 없음'}
                    markerColor="#219BFF"
                  />
                );
              })}
              {daily.data.sessions.map((lesson, index) => card(lesson, false, index))}
              {daily.data.events.length === 0 && daily.data.sessions.length === 0 && (
                <Text style={s.empty}>수업이 없는 날이에요</Text>
              )}
            </View>
          )}
        </View>
        {daily.status === 'ready' && daily.data.isToday && daily.data.upcoming.length > 0 && (
          <View>
            <Text role="heading" style={s.sectionLabel}>
              다가오는 수업
            </Text>
            <View style={s.list}>
              {daily.data.upcoming.map((lesson, index) => card(lesson, true, index))}
            </View>
          </View>
        )}
      </ScrollView>
      {adding && (
        <AddScheduleSheet
          students={entries}
          initialDate={selectedDate}
          onClose={() => setAdding(false)}
          onSave={onSaveEvent}
          onSaved={(value) => {
            onEventSaved?.(value);
            setNotice(
              `${dateLabel(value.date)} ${value.category} 일정을 넣었어요${value.visibleToParent ? ' · 학부모 링크에도 보여요' : ''}`,
            );
          }}
        />
      )}
      {notice && (
        <Modal transparent animationType="fade" onRequestClose={() => setNotice(null)}>
          <View
            style={{
              flex: 1,
              justifyContent: 'center',
              alignItems: 'center',
              backgroundColor: '#0006',
              padding: 24,
            }}
          >
            <View
              style={{
                backgroundColor: '#fff',
                padding: 24,
                borderRadius: 12,
                width: '100%',
                maxWidth: 342,
                gap: 16,
              }}
            >
              <Text role="status">{notice}</Text>
              <ActionButton label="확인" onPress={() => setNotice(null)} />
            </View>
          </View>
        </Modal>
      )}
    </SafeAreaView>
  );
}
function State({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <View style={{ gap: 8 }}>
      <Text role="alert" style={s.empty}>
        {message}
      </Text>
      <ActionButton label="다시 시도" variant="secondary" onPress={onRetry} />
    </View>
  );
}

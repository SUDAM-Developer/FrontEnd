import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { semantic } from '@/styles/colors';
import { BottomDim } from '@/components/BottomDim';
import { ActionButton } from '@/components/ActionButton';
import { normalizeDate, timeLabel, times } from './dateTime';
import { s } from './styles';
export function CalendarPicker({
  value,
  fallback,
  title = '보강 날짜 선택',
  calendarLabel = '보강 날짜 달력',
  onChange,
  onCancel,
  min,
}: {
  value: string;
  fallback: string;
  /** 이 날짜(YYYY-MM-DD)보다 앞은 고를 수 없습니다. */
  min?: string;
  title?: string;
  calendarLabel?: string;
  onChange: (date: string) => void;
  onCancel: () => void;
}) {
  let first = normalizeDate(value) ?? normalizeDate(fallback) ?? '2026-01-01';
  if (min && first < min) first = min;
  const initial = first.split('-').map(Number);
  const [month, setMonth] = useState({ year: initial[0], month: initial[1] });
  // 일정 화면 달력과 같게 월요일부터 시작합니다.
  const start = (new Date(Date.UTC(month.year, month.month - 1, 1)).getUTCDay() + 6) % 7;
  const count = new Date(Date.UTC(month.year, month.month, 0)).getUTCDate();
  function move(delta: number) {
    const d = new Date(Date.UTC(month.year, month.month - 1 + delta, 1));
    if (d.getUTCFullYear() < 1900 || d.getUTCFullYear() > 2100) return;
    setMonth({ year: d.getUTCFullYear(), month: d.getUTCMonth() + 1 });
  }
  return (
    <>
      <Text role="heading" style={s.heading}>
        {title}
      </Text>
      <View style={s.monthHeader}>
        <Pressable
          role="button"
          accessibilityLabel="이전 달"
          onPress={() => move(-1)}
          style={s.monthButton}
        >
          <Text style={s.monthArrow}>‹</Text>
        </Pressable>
        <Text style={s.monthText}>
          {month.year}년 {month.month}월
        </Text>
        <Pressable
          role="button"
          accessibilityLabel="다음 달"
          onPress={() => move(1)}
          style={s.monthButton}
        >
          <Text style={s.monthArrow}>›</Text>
        </Pressable>
      </View>
      <ScrollView
        style={s.calendarDays}
        keyboardShouldPersistTaps="handled"
        accessibilityLabel={calendarLabel}
      >
        <View style={s.week}>
          {['월', '화', '수', '목', '금', '토', '일'].map((day) => (
            <View key={day} style={s.day}>
              <Text style={s.weekText}>{day}</Text>
            </View>
          ))}
        </View>
        {Array.from({ length: Math.ceil((start + count) / 7) }, (_, row) => (
          <View key={row} style={s.week}>
            {Array.from({ length: 7 }, (_, col) => {
              const day = row * 7 + col - start + 1;
              const date = `${month.year}-${String(month.month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const disabled = Boolean(min && date < min);
              return day < 1 || day > count ? (
                <View key={col} style={s.day} />
              ) : (
                <Pressable
                  key={col}
                  role="button"
                  accessibilityLabel={`${month.year}년 ${month.month}월 ${day}일`}
                  accessibilityState={{ selected: normalizeDate(value) === date, disabled }}
                  disabled={disabled}
                  onPress={() => onChange(date)}
                  style={[s.day, normalizeDate(value) === date && s.selectedDay]}
                >
                  <Text
                    style={[
                      s.dayText,
                      normalizeDate(value) === date && s.selectedDayText,
                      disabled && s.disabledDayText,
                    ]}
                  >
                    {day}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </ScrollView>
      <View style={s.actions}>
        <BottomDim color={semantic.surface.subtle} />
        <ActionButton label="날짜 선택 취소" variant="secondary" onPress={onCancel} />
      </View>
    </>
  );
}
export function TimePicker({
  value,
  onChange,
  onCancel,
  options = times,
}: {
  value: string;
  options?: string[];
  onChange: (time: string) => void;
  onCancel: () => void;
}) {
  return (
    <>
      <Text role="heading" style={s.heading}>
        시간 선택
      </Text>
      <ScrollView style={s.timeList} keyboardShouldPersistTaps="handled">
        {options.map((time) => (
          <Pressable
            key={time}
            role="button"
            accessibilityLabel={timeLabel(time)}
            accessibilityState={{ selected: value === time }}
            onPress={() => onChange(time)}
            style={[s.timeOption, value === time && s.selectedTime]}
          >
            <Text style={s.timeOptionText}>{timeLabel(time)}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <View style={s.actions}>
        <BottomDim color={semantic.surface.subtle} />
        <ActionButton label="시간 선택 취소" variant="secondary" onPress={onCancel} />
      </View>
    </>
  );
}

import { Pressable, Text, View } from 'react-native';
import type { MonthlySchedule } from '@/apis/schedules';
import { monthDays } from './dates';
import { s } from './styles';
type Props = {
  month: string;
  selectedDate: string;
  data?: MonthlySchedule;
  colorFor: (id: number) => string;
  onSelect: (date: string) => void;
};
export function MonthCalendar({ month, selectedDate, data, colorFor, onSelect }: Props) {
  const dates = monthDays(month);
  const days = new Map(data?.days.map((day) => [day.date, day]));
  return (
    <View style={s.calendar} accessibilityLabel="월간 일정 달력">
      <View style={s.weekdays}>
        {['월', '화', '수', '목', '금', '토', '일'].map((day) => (
          <Text key={day} style={s.weekday}>
            {day}
          </Text>
        ))}
      </View>
      <View>
        {Array.from({ length: dates.length / 7 }, (_, row) => (
          <View key={row} style={s.week}>
            {dates.slice(row * 7, row * 7 + 7).map((date, index) => {
              if (!date) return <View key={`empty-${index}`} style={s.day} />;
              const info = days.get(date);
              return (
                <Pressable
                  key={date}
                  role="button"
                  accessibilityLabel={`${date} 일정${info ? `, 수업 ${info.lessonCount}건` : ''}`}
                  accessibilityState={{ selected: date === selectedDate }}
                  onPress={() => onSelect(date)}
                  style={[s.day, date === selectedDate && s.selected]}
                >
                  <Text style={[s.dayText, data?.today === date && s.today]}>
                    {Number(date.slice(8))}
                  </Text>
                  <View style={s.marks}>
                    <View style={s.dots}>
                      {info?.lessons.slice(0, 3).map((lesson, i) => (
                        <View
                          key={i}
                          style={[
                            s.dot,
                            {
                              backgroundColor: lesson.canceled
                                ? '#B5B9C0'
                                : colorFor(lesson.tutoringId),
                              borderWidth: lesson.makeup ? 1 : 0,
                              borderColor: '#0070EF',
                            },
                          ]}
                        />
                      ))}
                      {(info?.lessonCount ?? 0) > 3 && <Text style={{ fontSize: 7 }}>+</Text>}
                      {!!info?.eventCategories.length && <View style={s.square} />}
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}

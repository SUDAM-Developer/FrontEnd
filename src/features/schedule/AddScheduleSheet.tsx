import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CalendarIcon } from '@/components/CalendarIcon';
import { ActionButton } from '@/components/ActionButton';
import { Chip } from '@/components/Chip';
import { TextInput } from '@/components/TextInput';
import { ToggleSwitch } from '@/components/ToggleSwitch';
import { CalendarPicker } from '@/features/makeup/DateTimePicker';
import { useSubmission } from '@/features/session-record/useSubmission';
import type { ScheduleStudent } from '@/apis/schedules';
export const eventCategories = ['학교 시험', '교재비', '생일', '상담', '기타'] as const;
export type ScheduleEventInput = {
  category: string;
  tutoringId: number | null;
  date: string;
  memo: string;
  visibleToParent: boolean;
};
export type EventStudent = ScheduleStudent & { hasParentLink?: boolean };
type Props = {
  students: EventStudent[];
  initialDate: string;
  onClose: () => void;
  onSave?: (value: ScheduleEventInput, signal: AbortSignal) => Promise<void>;
  onSaved?: (value: ScheduleEventInput) => void;
};
export function AddScheduleSheet({ students, initialDate, onClose, onSave, onSaved }: Props) {
  const [category, setCategory] = useState<string>('학교 시험');
  const [student, setStudent] = useState<number | 'none' | null>(null);
  const [date, setDate] = useState(initialDate);
  const [memo, setMemo] = useState('');
  const [visible, setVisible] = useState(false);
  const [choosingStudent, setChoosingStudent] = useState(false);
  const [choosingDate, setChoosingDate] = useState(false);
  const submission = useSubmission();
  const insets = useSafeAreaInsets();
  const selected = students.find((item) => item.tutoringId === student);
  const shareable = selected?.hasParentLink === true;
  const valid = category.length > 0 && student !== null && /^\d{4}-\d{2}-\d{2}$/.test(date);
  const close = () => {
    if (!submission.pending) {
      if (choosingDate) setChoosingDate(false);
      else onClose();
    }
  };
  function save() {
    if (!onSave || !valid || submission.pending) return;
    const value = {
      category,
      tutoringId: typeof student === 'number' ? student : null,
      date,
      memo: memo.trim(),
      visibleToParent: shareable && visible,
    };
    void submission.run(
      (signal) => onSave(value, signal),
      () => {
        onSaved?.(value);
        onClose();
      },
    );
  }
  return (
    <Modal transparent animationType="slide" visible onRequestClose={close}>
      <KeyboardAvoidingView
        style={s.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable
          role="button"
          accessibilityLabel="일정 추가 닫기"
          disabled={submission.pending}
          onPress={close}
          style={StyleSheet.absoluteFill}
        />
        <View
          role="dialog"
          accessibilityLabel="일정 추가하기"
          accessibilityViewIsModal
          style={[s.sheet, { paddingBottom: Math.max(24, insets.bottom) }]}
        >
          <View style={s.handle} />
          {choosingDate ? (
            <View style={s.picker}>
              <CalendarPicker
                title="일정 날짜 선택"
                calendarLabel="일정 날짜 달력"
                value={date}
                fallback={initialDate}
                onChange={(value) => {
                  setDate(value);
                  setChoosingDate(false);
                }}
                onCancel={() => setChoosingDate(false)}
              />
            </View>
          ) : (
            <>
              <ScrollView contentContainerStyle={s.form} keyboardShouldPersistTaps="handled">
                <Text role="heading" style={s.title}>
                  일정 추가하기
                </Text>
                <Text style={s.subtitle}>
                  수업 말고 챙길 날을 넣어요. 달력에는 네모로 표시돼요.
                </Text>
                <View>
                  <Label text="종류" />
                  <View style={s.chips}>
                    {eventCategories.map((item) => (
                      <Chip
                        key={item}
                        label={item}
                        selected={category === item}
                        disabled={submission.pending}
                        onPress={() => setCategory(item)}
                      />
                    ))}
                  </View>
                </View>
                <View>
                  <Label text="학생" />
                  <View style={s.chips}>
                    <Pressable
                      role="button"
                      accessibilityLabel="학생 선택"
                      disabled={submission.pending || students.length === 0}
                      onPress={() => setChoosingStudent((value) => !value)}
                      style={[s.select, selected && s.selected]}
                    >
                      <Text style={selected ? s.selectedText : s.muted}>
                        {selected?.studentName ?? '학생 선택'}
                      </Text>
                    </Pressable>
                    <Pressable
                      role="radio"
                      accessibilityState={{ selected: student === 'none' }}
                      disabled={submission.pending}
                      onPress={() => {
                        setStudent('none');
                        setVisible(false);
                        setChoosingStudent(false);
                      }}
                      style={[s.select, student === 'none' && s.selected]}
                    >
                      <Text style={student === 'none' ? s.selectedText : s.muted}>학생 없이</Text>
                    </Pressable>
                  </View>
                  {choosingStudent && (
                    <View style={s.students}>
                      {students.map((item) => (
                        <Pressable
                          key={item.tutoringId}
                          role="radio"
                          accessibilityLabel={`${item.studentName} 선택`}
                          accessibilityState={{ selected: student === item.tutoringId }}
                          onPress={() => {
                            setStudent(item.tutoringId);
                            setVisible(false);
                            setChoosingStudent(false);
                          }}
                          style={s.studentOption}
                        >
                          <Text>{item.studentName}</Text>
                        </Pressable>
                      ))}
                    </View>
                  )}
                </View>
                <View>
                  <Label text="날짜" />
                  <Pressable
                    role="button"
                    accessibilityLabel="일정 날짜 선택"
                    disabled={submission.pending}
                    onPress={() => setChoosingDate(true)}
                    style={s.date}
                  >
                    <Text>{date.replaceAll('-', '.')}</Text>
                    <CalendarIcon />
                  </Pressable>
                </View>
                <View>
                  <Label text="메모" optional />
                  <TextInput
                    accessibilityLabel="일정 메모"
                    value={memo}
                    onChangeText={setMemo}
                    editable={!submission.pending}
                    placeholder="메모를 입력해 주세요"
                  />
                </View>
                <View>
                  <View style={s.toggle}>
                    <Text style={s.label}>학부모님 링크에도 보이기</Text>
                    <ToggleSwitch
                      accessibilityLabel="학부모님 링크에도 보이기"
                      value={visible && shareable}
                      onValueChange={setVisible}
                      disabled={!shareable || submission.pending}
                    />
                  </View>
                  <Text style={s.hint}>
                    {selected && selected.hasParentLink === undefined
                      ? '학부모 링크 여부를 확인하기 전에는 공유할 수 없어요.'
                      : visible && shareable
                        ? '학부모 링크에도 보여요. 회차와 정산에는 영향이 없어요.'
                        : '선생님만 보는 일정이에요. 회차와 정산에는 영향이 없어요.'}
                  </Text>
                </View>
                {!onSave && (
                  <Text style={s.muted}>
                    일정 저장 기능을 준비 중이에요. 입력 내용은 아직 저장되지 않아요.
                  </Text>
                )}
                {submission.error && (
                  <Text role="alert" style={s.error}>
                    저장하지 못했어요. 입력한 내용을 유지했으니 다시 시도해 주세요.
                  </Text>
                )}
              </ScrollView>
              <View style={s.footer}>
                <ActionButton
                  label={submission.error ? '다시 추가하기' : '추가하기'}
                  loading={submission.pending}
                  disabled={!onSave || !valid}
                  onPress={save}
                />
              </View>
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
function Label({ text, optional = false }: { text: string; optional?: boolean }) {
  return (
    <Text style={s.label}>
      {text}
      {!optional && <Text style={s.selectedText}>*</Text>}
    </Text>
  );
}
const s = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: '#0F111766' },
  sheet: {
    backgroundColor: '#FBFBFF',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    maxHeight: '92%',
  },
  handle: {
    width: 56,
    height: 4,
    borderRadius: 4,
    backgroundColor: '#E8EAF2',
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 12,
  },
  form: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 20, gap: 20 },
  title: { fontSize: 20, lineHeight: 28, fontWeight: '700', color: '#383D48' },
  subtitle: { fontSize: 13, lineHeight: 20, color: '#848A91', marginTop: -12 },
  label: { fontSize: 13, lineHeight: 20, fontWeight: '600', color: '#383D48', marginBottom: 8 },
  chips: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  select: {
    minHeight: 46,
    minWidth: 88,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E8EAF2',
    borderRadius: 4,
    backgroundColor: '#F7F8FB',
  },
  selected: { borderColor: '#219BFF', backgroundColor: '#EBF6FF' },
  selectedText: { color: '#0070EF' },
  muted: { color: '#848A91', fontSize: 13, lineHeight: 20 },
  students: { marginTop: 8, borderWidth: 1, borderColor: '#E8EAF2', borderRadius: 4 },
  studentOption: { padding: 12, minHeight: 44 },
  date: {
    minHeight: 60,
    backgroundColor: '#fff',
    borderColor: '#219BFF',
    borderWidth: 1,
    borderRadius: 4,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  toggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  hint: {
    backgroundColor: '#EBF6FF',
    color: '#0070EF',
    padding: 8,
    borderRadius: 4,
    fontSize: 12,
    lineHeight: 18,
  },
  footer: { paddingHorizontal: 24, paddingTop: 8 },
  error: { color: '#E45523', fontSize: 13 },
  picker: { padding: 24, maxHeight: 600 },
});

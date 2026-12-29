import { useEffect, useState } from 'react';
import { semantic } from '@/styles/colors';
import { BottomDim } from '@/components/BottomDim';
import { getTutorings } from '@/apis/tutorings';
import { apiMessage } from '@/hooks/useApiResource';
import { UncertainEventError } from '@/apis/events';
import { validEventDate, eventInput } from './eventModel';
import type { TeacherEvent } from './eventModel';
import {
  AccessibilityInfo,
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
const MEMO_MAX = 40;
export const eventCategories = ['학교 시험', '교재비', '생일', '상담', '기타'] as const;
export type ScheduleEventInput = {
  category: string;
  categoryOther?: string;
  tutoringId: number | null;
  date: string;
  memo: string;
  visibleToParent: boolean;
};
export type EventStudent = ScheduleStudent & {
  hasParentLink?: boolean;
  /** 학부모가 초대를 수락했는지. 없으면 과외 목록에서 확인합니다. */
  parentAccepted?: boolean;
};
type Props = {
  students: EventStudent[];
  initialDate: string;
  onClose: () => void;
  onSave?: (value: ScheduleEventInput, signal: AbortSignal) => Promise<void>;
  onSaved?: (value: ScheduleEventInput) => void;
  initialEvent?: TeacherEvent;
  onDelete?: (signal: AbortSignal) => Promise<void>;
  onDeleted?: () => void;
};
export function AddScheduleSheet({
  students,
  initialDate,
  onClose,
  onSave,
  onSaved,
  initialEvent,
  onDelete,
  onDeleted,
}: Props) {
  const initial = initialEvent ? eventInput(initialEvent) : null;
  const [category, setCategory] = useState<string>(initial?.category ?? '학교 시험');
  const [message, setMessage] = useState('');
  const [uncertain, setUncertain] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [student, setStudent] = useState<number | 'none' | null>(
    initial ? (initial.tutoringId ?? 'none') : null,
  );
  const [date, setDate] = useState(initial?.date ?? initialDate);
  const [categoryOther, setCategoryOther] = useState(initial?.categoryOther ?? '');
  const otherTooLong = category === '기타' && categoryOther.trim().length > 20;
  const [memo, setMemo] = useState(initial?.memo ?? '');
  const [visible, setVisible] = useState(initial?.visibleToParent ?? false);
  const [choosingStudent, setChoosingStudent] = useState(false);
  const [choosingDate, setChoosingDate] = useState(false);
  const submission = useSubmission();
  const insets = useSafeAreaInsets();
  const selected = students.find((item) => item.tutoringId === student);
  const [parentLink, setParentLink] = useState<{
    tutoringId: number;
    available?: boolean;
    error?: string;
  } | null>(null);
  const [parentRetry, setParentRetry] = useState(0);
  const selectedId = selected?.tutoringId;
  // 링크가 없으면 볼 것도 없이 공유할 수 없고, 있으면 수락했는지 확인합니다.
  const knownAccepted = selected?.hasParentLink === false ? false : selected?.parentAccepted;
  useEffect(() => {
    if (selectedId === undefined || knownAccepted !== undefined) return;
    const controller = new AbortController();
    getTutorings(controller.signal)
      .then(({ items }) => {
        if (!controller.signal.aborted)
          setParentLink({
            tutoringId: selectedId,
            available:
              items.find((item) => item.tutoringId === selectedId)?.parentStatus === 'ACCEPTED',
          });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted)
          setParentLink({ tutoringId: selectedId, error: apiMessage(error) });
      });
    return () => controller.abort();
  }, [selectedId, knownAccepted, parentRetry]);
  const linkState = parentLink?.tutoringId === selectedId ? parentLink : null;
  const shareable = knownAccepted ?? linkState?.available ?? false;
  const checkingParent =
    !!selected &&
    knownAccepted === undefined &&
    linkState?.available === undefined &&
    !linkState?.error;
  const parentHint = checkingParent
    ? '학부모 연결 정보를 확인하고 있어요'
    : linkState?.error
      ? '학부모 연결 정보를 불러오지 못했어요. 다시 확인해 주세요'
      : visible && !shareable
        ? '학부모님이 초대를 수락하기 전이에요. 공유를 끄거나 다른 학생을 선택해 주세요'
        : selected && !shareable
          ? '학부모님이 초대를 수락하면 공유할 수 있어요'
          : visible && shareable
            ? '학부모 링크에도 보여요. 회차와 정산에는 영향이 없어요.'
            : '선생님만 보는 일정이에요. 회차와 정산에는 영향이 없어요.';
  useEffect(() => {
    if (Platform.OS === 'ios' && selectedId !== undefined)
      AccessibilityInfo.announceForAccessibility(parentHint);
  }, [parentHint, selectedId]);
  const memoLength = memo.trim().length;
  const memoTooLong = memoLength > MEMO_MAX;
  const memoCount = `(${memoLength}/${MEMO_MAX})`;
  const valid =
    category.length > 0 &&
    student !== null &&
    validEventDate(date) &&
    !memoTooLong &&
    !otherTooLong &&
    (student === 'none' || !!selected) &&
    (!visible || shareable);
  const close = () => {
    if (!submission.pending) {
      if (choosingDate) setChoosingDate(false);
      else onClose();
    }
  };
  function save() {
    if (!onSave || !valid || submission.pending || uncertain) return;
    setMessage('');
    const value = {
      category,
      categoryOther: category === '기타' ? categoryOther.trim() : '',
      tutoringId: typeof student === 'number' ? student : null,
      date,
      memo: memo.trim(),
      visibleToParent: shareable && visible,
    };
    void submission.run(
      async (signal) => {
        try {
          await onSave(value, signal);
        } catch (error) {
          if (!signal.aborted) {
            setMessage(apiMessage(error));
            setUncertain(error instanceof UncertainEventError);
          }
          throw error;
        }
      },
      () => {
        onSaved?.(value);
        onClose();
      },
    );
  }
  const memoInput = (
    <TextInput
      accessibilityLabel="일정 메모"
      value={memo}
      onChangeText={setMemo}
      editable={!submission.pending}
      placeholder="메모를 입력해 주세요"
      errorMessage={memoTooLong ? `메모는 ${MEMO_MAX}자까지 입력할 수 있어요` : undefined}
    />
  );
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
          accessibilityLabel={initialEvent ? '일정 수정하기' : '일정 추가하기'}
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
                  {initialEvent ? '일정 수정하기' : '일정 추가하기'}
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
                      accessibilityState={{ expanded: choosingStudent }}
                      onPress={() => {
                        if (student === 'none') {
                          setStudent(null);
                          setVisible(false);
                        }
                        setChoosingStudent((value) => !value);
                      }}
                      style={[s.select, (selected || choosingStudent) && s.selected]}
                    >
                      <Text
                        style={[s.selectLabel, (selected || choosingStudent) && s.selectedText]}
                      >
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
                      <Text style={[s.selectLabel, student === 'none' && s.selectedText]}>
                        학생 없이
                      </Text>
                    </Pressable>
                  </View>
                  {students.length === 0 && (
                    <Text style={s.muted}>
                      선택할 학생이 없어요. 학생 없이 일정을 추가할 수 있어요.
                    </Text>
                  )}
                  {choosingStudent && (
                    <View style={s.students}>
                      {students.map((item) => (
                        <Pressable
                          key={item.tutoringId}
                          role="radio"
                          disabled={submission.pending}
                          accessibilityLabel={`${item.studentName} 선택`}
                          accessibilityState={{ selected: student === item.tutoringId }}
                          onPress={() => {
                            if (student !== item.tutoringId) setParentLink(null);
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
                {category === '기타' && (
                  <View>
                    <Label
                      text="기타 내용"
                      optional
                      count={`(${categoryOther.trim().length}/20)`}
                      over={otherTooLong}
                    />
                    <TextInput
                      accessibilityLabel="기타 일정 내용"
                      value={categoryOther}
                      onChangeText={setCategoryOther}
                      editable={!submission.pending}
                      placeholder="직접 입력해주세요"
                      errorMessage={otherTooLong ? '기타 내용은 20자까지 쓸 수 있어요.' : undefined}
                    />
                  </View>
                )}
                <View>
                  <Label text="메모" optional count={memoCount} over={memoTooLong} />
                  {memoInput}
                </View>
                {selected && (
                  <View>
                    <View style={s.toggle}>
                      <Text style={s.label}>학부모님 링크에도 보이기</Text>
                      <ToggleSwitch
                        accessibilityLabel="학부모님 링크에도 보이기"
                        value={visible}
                        onValueChange={setVisible}
                        disabled={(!shareable && !visible) || submission.pending}
                      />
                    </View>
                    <Text style={s.hint} role="status" accessibilityLiveRegion="polite">
                      {parentHint}
                    </Text>
                  </View>
                )}
                {selected && linkState?.error && (
                  <ActionButton
                    label="학부모 연결 다시 확인"
                    variant="secondary"
                    disabled={submission.pending}
                    onPress={() => {
                      setParentLink(null);
                      setParentRetry((value) => value + 1);
                    }}
                  />
                )}
                {!onSave && (
                  <Text style={s.muted}>
                    일정 저장 기능을 준비 중이에요. 입력 내용은 아직 저장되지 않아요.
                  </Text>
                )}
                {Boolean(submission.error) && (
                  <Text role="alert" style={s.error}>
                    {message || '저장하지 못했어요. 입력한 내용을 유지했으니 다시 시도해 주세요.'}
                  </Text>
                )}
              </ScrollView>
              <View style={s.footer}>
                <BottomDim color={semantic.surface.subtle} />
                <ActionButton
                  label={
                    initialEvent ? '수정 저장하기' : submission.error ? '다시 추가하기' : '추가하기'
                  }
                  loading={submission.pending}
                  disabled={!onSave || !valid || uncertain}
                  onPress={save}
                />
                {initialEvent &&
                  onDelete &&
                  (deleting ? (
                    <>
                      <Text role="alert" style={s.error}>
                        이 일정을 삭제할까요? 삭제하면 달력과 학부모 링크에서 사라져요.
                      </Text>
                      <ActionButton
                        label="일정 삭제 확정"
                        variant="danger"
                        disabled={submission.pending}
                        onPress={() => {
                          setMessage('');
                          void submission.run(
                            async (signal) => {
                              try {
                                await onDelete(signal);
                              } catch (error) {
                                if (!signal.aborted) setMessage(apiMessage(error));
                                throw error;
                              }
                            },
                            () => {
                              onDeleted?.();
                              onClose();
                            },
                          );
                        }}
                      />
                      <ActionButton
                        label="삭제 취소"
                        variant="secondary"
                        disabled={submission.pending}
                        onPress={() => setDeleting(false)}
                      />
                    </>
                  ) : (
                    <ActionButton
                      label="일정 삭제"
                      variant="secondary"
                      disabled={submission.pending}
                      onPress={() => setDeleting(true)}
                    />
                  ))}
                {uncertain && (
                  <ActionButton
                    label="달력에서 저장 결과 확인"
                    variant="secondary"
                    onPress={() => {
                      onDeleted?.();
                      onClose();
                    }}
                  />
                )}
              </View>
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
function Label({
  text,
  optional = false,
  count,
  over = false,
}: {
  text: string;
  optional?: boolean;
  count?: string;
  over?: boolean;
}) {
  return (
    <Text style={s.label}>
      {text}
      {!optional && <Text style={s.selectedText}>*</Text>}
      {Boolean(count) && <Text style={[s.count, over && s.error]}> {count}</Text>}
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
  count: { color: '#848A91', fontSize: 12, fontWeight: '400', textAlign: 'right' },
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
  // 선택 여부와 상관없이 글자 크기는 같고 색만 바뀝니다.
  selectLabel: { fontSize: 15, lineHeight: 20, color: '#848A91' },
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

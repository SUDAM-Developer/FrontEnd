import { Pressable, StyleSheet, Text, View } from 'react-native';
import { TUTORING_TEXTBOOK_DRAFT, useTutoringDraft } from './TutoringDraftProvider';
import {
  MAX_TEXTBOOKS,
  endsTooEarly,
  formatClock,
  minuteSchedules,
  offTimeUnit,
  validSchedule,
} from './createModel';
import type { ScheduleDraft, TextbookDraft } from './createModel';
import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { ChipSelectField, TextField } from './FormFields';
import { TutoringFormLayout } from './TutoringFormLayout';
import type { PrefillSource } from './TutoringFormLayout';
import { AddBookButton } from '@/features/session-record/AddBookButton';
import { semantic } from '@/styles/colors';
import { typography } from '@/styles/typography';
import { TutoringBookFields } from './TutoringBookFields';
import { emptyBookInput, textbookDraft, textbookInputs, validBookInput } from './textbookForm';
import type { BookInput } from './textbookForm';
type EditorState = { index: number; before: BookInput | null };
type KeptTextbooks = TextbookDraft & {
  expandedBook?: number | null;
  bookEditor?: EditorState | null;
  bookInputs?: BookInput[];
};

const END_TIME_MESSAGE = '같은 날의 시작 시간보다 늦은 시간을 입력해 주세요.';
const TIME_UNIT_MESSAGE = '수업 시간을 확인해 주세요. 수업은 10분 단위어야 해요.';

export type TextbookScreenProps = {
  /** 없으면 안내 메시지를 보여 주지 않습니다. */
  prefillSource?: PrefillSource;
};

/** T-05 과외 만들기 · 교재 (3/5 단계) */
export function TextbookScreen({ prefillSource }: TextbookScreenProps) {
  const { textbook, setTextbook, curriculumHandoff, formDrafts } = useTutoringDraft();
  // [다음] 전에 뒤로 갔다 와도 입력하던 값이 남습니다.
  const [initial] = useState(
    () => (formDrafts.get(TUTORING_TEXTBOOK_DRAFT) as KeptTextbooks | undefined) ?? textbook,
  );
  const [schedules, setSchedules] = useState<ScheduleDraft[]>(() =>
    minuteSchedules(initial?.schedules ?? []),
  );
  const [books, setBooks] = useState(
    () =>
      (initial as KeptTextbooks | undefined)?.bookInputs ??
      textbookInputs(initial, curriculumHandoff?.textbooks.slice(1)),
  );
  const [expanded, setExpanded] = useState<number | null>(() => {
    const value = (initial as KeptTextbooks | undefined)?.expandedBook;
    return value === undefined ? 0 : value;
  });
  const [editor, setEditor] = useState<EditorState | null>(() => {
    const kept = initial as KeptTextbooks | undefined;
    return kept && 'bookEditor' in kept ? (kept.bookEditor ?? null) : { index: 0, before: null };
  });
  const [bookError, setBookError] = useState('');
  const plainFirst = books.length === 1 && editor?.index === 0 && editor.before === null;
  useEffect(() => {
    formDrafts.set(TUTORING_TEXTBOOK_DRAFT, {
      ...textbookDraft(books, schedules),
      expandedBook: expanded,
      bookEditor: editor,
      bookInputs: books,
    });
  }, [formDrafts, books, schedules, expanded, editor]);
  const validBooks =
    books.length > 0 &&
    books.length <= MAX_TEXTBOOKS &&
    books.every((book, index) => validBookInput(book, index === 0));
  const canProceed =
    validBooks &&
    (editor === null || plainFirst) &&
    schedules.length > 0 &&
    schedules.every(validSchedule);
  function finishBook() {
    if (!editor || !validBookInput(books[editor.index], editor.index === 0)) {
      setBookError('교재명·진도 단위와 숫자 진도를 확인해 주세요.');
      return;
    }
    setBookError('');
    setEditor(null);
  }
  function cancelBook() {
    if (!editor) return;
    const { index, before } = editor;
    setBooks((current) =>
      before
        ? current.map((book, i) => (i === index ? before : book))
        : current.filter((_, i) => i !== index),
    );
    setExpanded(before ? index : null);
    setEditor(null);
    setBookError('');
  }
  function addBook() {
    if (books.length >= MAX_TEXTBOOKS) return;
    if (!validBooks) {
      setBookError('먼저 입력한 교재 정보를 확인해 주세요.');
      return;
    }
    setBooks((current) => [...current, emptyBookInput()]);
    setExpanded(books.length);
    setEditor({ index: books.length, before: null });
    setBookError('');
  }

  // 실제 입력한 교재·정규 일정을 최종 생성 요청에 전달합니다.
  const handleNext = () => {
    if (!canProceed) return;
    setTextbook(textbookDraft(books, schedules));
    router.push({
      pathname: '/tutoring/settlement',
      params: prefillSource ? { source: prefillSource } : {},
    });
  };

  return (
    <TutoringFormLayout
      step={3}
      prefillSource={prefillSource}
      canProceed={canProceed}
      submitting={false}
      onNext={handleNext}
    >
      <View style={s.books}>
        <Text style={s.label}>
          교재 (학생당 1~5권)<Text style={s.required}>*</Text>
        </Text>
        {books.map((book, index) => {
          const opened = expanded === index || editor?.index === index;
          const editing = editor?.index === index;
          return (
            <View key={index} style={plainFirst && index === 0 ? s.first : s.card}>
              {!(plainFirst && index === 0) && (
                <View style={s.header}>
                  <Pressable
                    role="button"
                    accessibilityLabel={`교재 ${index + 1} ${book.name || '새 교재'} 세부 내용`}
                    accessibilityState={{ expanded: opened }}
                    disabled={editor !== null}
                    onPress={() => setExpanded(opened ? null : index)}
                    style={s.bookName}
                  >
                    <Text
                      style={s.label}
                    >{`교재 ${index + 1}${!opened && book.name ? ` · ${book.name}` : ''}`}</Text>
                    <Text style={s.hint}>{opened ? '접기' : '펼치기'}</Text>
                  </Pressable>
                  {editing ? (
                    <View style={s.actions}>
                      {(editor.before !== null || index > 0) && (
                        <Pressable
                          role="button"
                          accessibilityLabel={`교재 ${index + 1} 수정 취소`}
                          onPress={cancelBook}
                        >
                          <Text style={s.hint}>취소</Text>
                        </Pressable>
                      )}
                      <Pressable
                        role="button"
                        accessibilityLabel={`교재 ${index + 1} ${editor.before ? '수정 완료' : '등록하기'}`}
                        onPress={finishBook}
                      >
                        <Text style={s.link}>{editor.before ? '완료' : '등록하기'}</Text>
                      </Pressable>
                    </View>
                  ) : (
                    <Pressable
                      role="button"
                      accessibilityLabel={`교재 ${index + 1} 수정하기`}
                      disabled={editor !== null}
                      onPress={() => {
                        setEditor({ index, before: { ...book } });
                        setExpanded(index);
                      }}
                    >
                      <Text style={s.link}>수정하기</Text>
                    </Pressable>
                  )}
                </View>
              )}
              {opened && (
                <View style={plainFirst ? undefined : s.body}>
                  <TutoringBookFields
                    book={book}
                    first={index === 0}
                    readonly={!editing}
                    onChange={(value) =>
                      setBooks((current) => current.map((item, i) => (i === index ? value : item)))
                    }
                  />
                  {index > 0 && editing && editor.before && (
                    <Pressable
                      role="button"
                      accessibilityLabel={`교재 ${index + 1} 삭제`}
                      onPress={() => {
                        setBooks((current) => current.filter((_, i) => i !== index));
                        setEditor(null);
                        setExpanded(null);
                        setBookError('');
                      }}
                    >
                      <Text style={s.hint}>교재 삭제</Text>
                    </Pressable>
                  )}
                </View>
              )}
            </View>
          );
        })}
        {bookError ? (
          <Text role="alert" style={s.error}>
            {bookError}
          </Text>
        ) : null}
        {books.length < MAX_TEXTBOOKS && (editor === null || plainFirst) && (
          <AddBookButton onPress={addBook} />
        )}
      </View>
      <ChipSelectField
        label="수업 요일"
        options={['월', '화', '수', '목', '금', '토', '일'] as const}
        isSelected={(day) =>
          schedules.some(
            (v) => v.dayOfWeek === ['월', '화', '수', '목', '금', '토', '일'].indexOf(day) + 1,
          )
        }
        onPress={(day) => {
          const d = ['월', '화', '수', '목', '금', '토', '일'].indexOf(day) + 1;
          setSchedules((prev) =>
            prev.some((v) => v.dayOfWeek === d)
              ? prev.filter((v) => v.dayOfWeek !== d)
              : [...prev, { dayOfWeek: d, startTime: '', endTime: '' }].sort(
                  (a, b) => a.dayOfWeek - b.dayOfWeek,
                ),
          );
        }}
      />
      {schedules.map((item) => (
        <View key={item.dayOfWeek} style={{ gap: 12 }}>
          <TextField
            label={`${['월', '화', '수', '목', '금', '토', '일'][item.dayOfWeek - 1]}요일 시작 시간`}
            placeholder="HH:mm (예: 18:00)"
            value={item.startTime}
            keyboardType="number-pad"
            errorMessage={offTimeUnit(item.startTime) ? TIME_UNIT_MESSAGE : undefined}
            onChangeText={(value) =>
              setSchedules((prev) =>
                prev.map((v) =>
                  v.dayOfWeek === item.dayOfWeek
                    ? { ...v, startTime: formatClock(v.startTime, value) }
                    : v,
                ),
              )
            }
          />
          <TextField
            label={`${['월', '화', '수', '목', '금', '토', '일'][item.dayOfWeek - 1]}요일 종료 시간`}
            placeholder="HH:mm (예: 19:30)"
            value={item.endTime}
            keyboardType="number-pad"
            errorMessage={
              offTimeUnit(item.endTime)
                ? TIME_UNIT_MESSAGE
                : endsTooEarly(item)
                  ? END_TIME_MESSAGE
                  : undefined
            }
            onChangeText={(value) =>
              setSchedules((prev) =>
                prev.map((v) =>
                  v.dayOfWeek === item.dayOfWeek
                    ? { ...v, endTime: formatClock(v.endTime, value) }
                    : v,
                ),
              )
            }
            helperText={END_TIME_MESSAGE}
          />
        </View>
      ))}
    </TutoringFormLayout>
  );
}

const s = StyleSheet.create({
  books: { gap: 16 },
  first: { gap: 20 },
  card: { backgroundColor: semantic.surface.subtle, borderRadius: 8, padding: 16 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  bookName: { flex: 1, gap: 4, minHeight: 44, justifyContent: 'center' },
  body: {
    gap: 16,
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 0.5,
    borderTopColor: semantic.border.default,
  },
  label: { ...typography.body[4].semiBold, color: semantic.text.default.neutral },
  required: { color: semantic.text.brand.assistive },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  link: {
    ...typography.body[4].semiBold,
    color: semantic.text.brand.assistive,
    paddingVertical: 8,
  },
  hint: { ...typography.body[5].medium, color: semantic.text.default.weak, paddingVertical: 8 },
  error: { ...typography.body[4].medium, color: semantic.text.feedback.alert },
});

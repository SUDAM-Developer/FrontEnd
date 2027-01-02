import { BottomDim } from '@/components/BottomDim';
import { hasPreviousHomework, validProgressValue } from '@/features/lesson-api/model';
import { TextbookProgressCard } from '@/components/TextbookProgressCard';
import { useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActionButton } from '@/components/ActionButton';
import { Chip } from '@/components/Chip';
import { Loading } from '@/components/Loading';
import { TextInput } from '@/components/TextInput';
import arrowBackImage from '../../../assets/images/arrow_back.svg';
import { AddBookButton } from './AddBookButton';
import { BookEditor } from './BookEditor';
import { Choices } from './Choices';
import { CancellationSheet } from './CancellationSheet';
import { CancellationComplete } from './CancellationComplete';
import { RecordComplete } from './RecordComplete';
import { r } from './recordStyles';
import { s } from './styles';
import { useSubmission } from './useSubmission';
import type {
  BookProgress,
  CancellationResult,
  HomeworkStatus,
  LessonContext,
  SaveCancellation,
  SaveRecord,
  SessionRecordResult,
  RecordShareTarget,
  SessionRecord,
  Textbook,
  Understanding,
} from './types';

type Props = {
  lesson: LessonContext;
  allowBookEditing?: boolean;
  sharingAvailable?: boolean;
  sharingUnavailableMessage?: string;
  onRetrySharing?: () => void;
  parentUpdateEnabled?: boolean;
  homeworkShareEnabled?: boolean;
  homeworkToParent?: boolean;
  numericProgress?: boolean;
  saveBlocked?: boolean;
  saveError?: string;
  onChangeDate?: () => void;
  recordHint?: string;
  cancellationAvailable?: boolean;
  onRegisterBook?: (book: Omit<Textbook, 'id'>, signal: AbortSignal) => Promise<Textbook>;
  onSaveRecord: SaveRecord;
  onSaveCancellation: SaveCancellation;
  onBack: () => void;
  onHome: () => void;
  onCoordinate: () => void;
  onShare: (target: RecordShareTarget) => void | Promise<void>;
  onReport: () => void;
  initialFilled?: boolean;
  initialDirect?: boolean;
  initialSheet?: boolean;
  initialCompletion?: CancellationResult;
  initialSaved?: { record: SessionRecord; result: SessionRecordResult };
  onRecorded?: (record: SessionRecord) => void;
};
export function SessionRecordScreen({
  lesson,
  allowBookEditing = true,
  sharingAvailable = true,
  sharingUnavailableMessage,
  onRetrySharing,
  parentUpdateEnabled = true,
  homeworkShareEnabled = true,
  homeworkToParent = false,
  numericProgress = false,
  saveBlocked = false,
  saveError,
  onChangeDate,
  recordHint,
  cancellationAvailable = true,
  onSaveRecord,
  onRegisterBook,
  onSaveCancellation,
  onBack,
  onHome,
  onCoordinate,
  onShare,
  onReport,
  initialFilled = false,
  initialDirect = false,
  initialSheet = false,
  initialCompletion,
  initialSaved,
  onRecorded,
}: Props) {
  const [books, setBooks] = useState<Textbook[]>(lesson.textbooks);
  const [progress, setProgress] = useState<Record<string, string>>(() =>
    initialFilled
      ? Object.fromEntries(
          lesson.textbooks.map((book, i) => [book.id, book.suggestions[i === 1 ? 1 : 0] ?? '']),
        )
      : {},
  );
  const [customProgress, setCustomProgress] = useState<Record<string, string>>({});
  const [understanding, setUnderstanding] = useState<Understanding | null>(
    initialFilled ? '중' : null,
  );
  const selectedUnderstanding = understanding;
  const [homework, setHomework] = useState<HomeworkStatus | null>(initialFilled ? '일부' : null);
  const [nextHomework, setNextHomework] = useState(initialDirect ? '직접' : '');
  const [customHomework, setCustomHomework] = useState('');
  const [observation, setObservation] = useState('');
  const [editingBook, setEditingBook] = useState(allowBookEditing && lesson.textbooks.length === 0);
  const [sheet, setSheet] = useState(initialSheet);
  const [completion, setCompletion] = useState<CancellationResult | undefined>(initialCompletion);
  const [saved, setSaved] = useState<{ record: SessionRecord; result: SessionRecordResult } | null>(
    initialSaved ?? null,
  );
  const [discard, setDiscard] = useState(false);
  const nextBookId = useRef(0);
  const submit = useSubmission();
  const bookSubmit = useSubmission();
  const [bookError, setBookError] = useState('');
  const validProgress =
    (books.length > 0 || !allowBookEditing) &&
    books.every(
      (book) =>
        Boolean(progress[book.id]) &&
        (progress[book.id] !== '직접' || Boolean(customProgress[book.id]?.trim())) &&
        (!numericProgress ||
          progress[book.id] === '안 함' ||
          validProgressValue(
            progress[book.id] === '직접'
              ? (customProgress[book.id] ?? '')
              : (progress[book.id] ?? ''),
            book.minimumProgress ?? 0,
          )),
    );
  const canSave =
    !saveBlocked &&
    validProgress &&
    selectedUnderstanding !== null &&
    (homework !== null || (numericProgress && !hasPreviousHomework(lesson.previousHomework))) &&
    !editingBook;
  const dirty =
    Object.values(progress).some(Boolean) ||
    selectedUnderstanding !== null ||
    homework !== null ||
    Boolean(observation) ||
    Boolean(nextHomework) ||
    books.length !== lesson.textbooks.length ||
    editingBook;
  function save() {
    if (
      !canSave ||
      submit.pending ||
      !selectedUnderstanding ||
      (!homework && (!numericProgress || hasPreviousHomework(lesson.previousHomework)))
    )
      return;
    Keyboard.dismiss();
    const entries: BookProgress[] = books.map((book) => ({
      book: { ...book, suggestions: [...book.suggestions] },
      value: progress[book.id] === '직접' ? customProgress[book.id].trim() : progress[book.id],
      skipped: progress[book.id] === '안 함',
    }));
    const record: SessionRecord = {
      lessonId: lesson.lessonId,
      progress: entries,
      understanding: selectedUnderstanding,
      previousHomework: homework ?? '안함',
      nextHomework:
        nextHomework === '직접'
          ? customHomework.trim()
          : nextHomework === '없음'
            ? ''
            : nextHomework,
      observation: observation.trim(),
    };
    void submit.run(
      (signal) => onSaveRecord(record, signal),
      (result) => {
        setSaved({ record, result });
        onRecorded?.(record);
      },
    );
  }
  function register(book: Omit<Textbook, 'id'>) {
    if (books.length >= 5 || bookSubmit.pending) return;
    setBookError('');
    if (onRegisterBook) {
      void bookSubmit.run(
        async (signal) => {
          try {
            return await onRegisterBook(book, signal);
          } catch (error) {
            if (!signal.aborted)
              setBookError(
                error instanceof Error
                  ? error.message
                  : '교재를 추가하지 못했어요. 다시 시도해 주세요.',
              );
            throw error;
          }
        },
        (created) => {
          setBooks((current) =>
            current.some((v) => v.id === created.id) ? current : [...current, created],
          );
          setEditingBook(false);
          submit.clearError();
        },
      );
      return;
    }
    const id = `local-book-${++nextBookId.current}`;
    setBooks((current) => [...current, { ...book, id }]);
    setEditingBook(false);
    submit.clearError();
  }
  function leave() {
    if (submit.pending) return;
    if (dirty) setDiscard(true);
    else onBack();
  }
  if (saved)
    return (
      <RecordComplete
        lesson={lesson}
        sharingAvailable={sharingAvailable}
        sharingUnavailableMessage={sharingUnavailableMessage}
        onRetrySharing={onRetrySharing}
        parentUpdateEnabled={parentUpdateEnabled}
        homeworkShareEnabled={homeworkShareEnabled}
        homeworkToParent={homeworkToParent}
        record={saved.record}
        result={saved.result}
        onShare={onShare}
        onReport={onReport}
        onHome={onHome}
      />
    );
  if (completion)
    return (
      <CancellationComplete
        result={completion}
        teacherLabel={lesson.teacherLabel}
        onHome={onHome}
        onCoordinate={onCoordinate}
        onReport={onReport}
      />
    );
  // 지난 숙제가 없는 운영 회차는 수행 여부를 고를 수 없어 필수 표시를 하지 않습니다.
  const homeworkRequired = !(numericProgress && !hasPreviousHomework(lesson.previousHomework));
  const hasBooks = books.length > 0;
  const required = <Text style={r.required}>*</Text>;
  return (
    <SafeAreaView style={s.safe}>
      <KeyboardAvoidingView
        style={s.phone}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={r.header}>
          <Pressable
            role="button"
            accessibilityLabel="수업 기록 뒤로 가기"
            disabled={submit.pending}
            onPress={leave}
            style={r.back}
          >
            <Image source={arrowBackImage} style={r.backIcon} />
          </Pressable>
          <Text role="heading" style={r.headerTitle}>
            수업 기록
          </Text>
          {cancellationAvailable && (
            <Pressable
              role="button"
              accessibilityLabel="휴강 기록하기"
              disabled={submit.pending || saveBlocked}
              onPress={() => {
                Keyboard.dismiss();
                setSheet(true);
              }}
              style={r.cancelLesson}
            >
              <Text style={r.cancelLessonText}>휴강</Text>
            </Pressable>
          )}
        </View>
        <ScrollView
          style={s.scroll}
          contentContainerStyle={r.content}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={r.student}>{lesson.studentName} 학생</Text>
          <Text style={r.lessonTitle}>
            {lesson.dateLabel}, <Text style={s.blue}>{lesson.sessionNumber}</Text>회차
          </Text>
          {recordHint && <Text style={r.recordHint}>{recordHint}</Text>}
          {onChangeDate && (
            <ActionButton
              label="기록 날짜 변경"
              variant="text"
              disabled={submit.pending || saveBlocked}
              onPress={onChangeDate}
            />
          )}

          <View
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={lesson.totalCount}
            aria-valuenow={lesson.sessionNumber}
            accessibilityLabel="기록 후 인정 회차"
            style={r.track}
          >
            {Array.from({ length: lesson.totalCount }, (_, i) => (
              <View key={i} style={[r.segment, i < lesson.sessionNumber && r.filledSegment]} />
            ))}
          </View>
          <Text style={r.progressText}>
            기록하면 정산{' '}
            <Text style={s.blue}>
              {lesson.sessionNumber}/{lesson.totalCount}
            </Text>
            회차가 돼요
          </Text>
          <View style={r.section}>
            {/* 등록한 교재가 없으면 시안처럼 라벨과 등록 카드를 12px 띄웁니다. */}
            <Text style={[r.label, !hasBooks && r.emptyBooksLabel]}>
              교재별 진도{hasBooks && required}
            </Text>
            {books.map((book) => (
              <TextbookProgressCard
                key={book.id}
                title={book.name}
                previousProgress={book.previousProgress}
              >
                {book.previousProgress && book.suggestions.length > 0 && (
                  <View style={r.chips}>
                    {[...book.suggestions, '안 함', '직접'].map((value) => (
                      <View
                        key={value}
                        style={(value === '안 함' || value === '직접') && r.shortChip}
                      >
                        <Chip
                          // 저장 값은 숫자 그대로 두고 글자에만 단위를 붙입니다.
                          label={book.unit && /^\d+$/.test(value) ? `${book.unit} ${value}` : value}
                          muted
                          fill
                          selected={progress[book.id] === value}
                          disabled={submit.pending}
                          onPress={() => {
                            submit.clearError();
                            setProgress((current) => ({
                              ...current,
                              [book.id]: current[book.id] === value ? '' : value,
                            }));
                          }}
                        />
                      </View>
                    ))}
                  </View>
                )}
                {(!book.previousProgress ||
                  book.suggestions.length === 0 ||
                  progress[book.id] === '직접') && (
                  <TextInput
                    accessibilityLabel={`${book.name} 진도 직접 입력`}
                    value={customProgress[book.id] ?? ''}
                    editable={!submit.pending}
                    maxLength={numericProgress ? 10 : 100}
                    keyboardType={numericProgress ? 'number-pad' : 'default'}
                    placeholder="진도를 직접 입력해주세요"
                    errorMessage={
                      numericProgress &&
                      Boolean(customProgress[book.id]) &&
                      !validProgressValue(customProgress[book.id], book.minimumProgress ?? 0)
                        ? validProgressValue(customProgress[book.id])
                          ? `지난 진도(${book.minimumProgress ?? 0})와 같거나 큰 숫자를 입력해 주세요.`
                          : '진도를 확인해 주세요. 입력 가능한 숫자 범위를 벗어났어요.'
                        : undefined
                    }
                    onChangeText={(value) => {
                      submit.clearError();
                      setCustomProgress((current) => ({ ...current, [book.id]: value }));
                      setProgress((current) => ({ ...current, [book.id]: '직접' }));
                    }}
                  />
                )}
                {book.id.startsWith('local-book-') && (
                  <Pressable
                    role="button"
                    accessibilityLabel={`${book.name} 교재 삭제`}
                    disabled={submit.pending}
                    onPress={() => setBooks((current) => current.filter((v) => v.id !== book.id))}
                  >
                    <Text style={s.previous}>교재 삭제</Text>
                  </Pressable>
                )}
              </TextbookProgressCard>
            ))}
            {allowBookEditing && (
              <>
                {editingBook && (
                  <BookEditor
                    number={books.length + 1}
                    cancellable={hasBooks}
                    disabled={submit.pending || bookSubmit.pending}
                    numericStart={numericProgress}
                    onRegister={register}
                    onCancel={() => setEditingBook(false)}
                  />
                )}
                {bookError && (
                  <Text role="alert" style={s.warning}>
                    {bookError}
                  </Text>
                )}
                <AddBookButton
                  disabled={
                    editingBook || submit.pending || bookSubmit.pending || books.length >= 5
                  }
                  onPress={() => setEditingBook(true)}
                />
                {books.length >= 5 && (
                  <Text style={s.previous}>교재는 최대 5권까지 등록할 수 있어요.</Text>
                )}
              </>
            )}
          </View>
          <View style={r.section}>
            <Text style={r.label}>이해도{required}</Text>
            <Choices
              label="이해도"
              options={['상', '중', '하'] as const}
              value={selectedUnderstanding}
              disabled={submit.pending}
              onChange={(value) => {
                submit.clearError();
                setUnderstanding(value);
              }}
            />
          </View>
          <View style={r.section}>
            <Text style={r.label}>지난 숙제 수행{homeworkRequired && required}</Text>
            {numericProgress && (
              <Text style={s.previous}>{lesson.previousHomework ?? '지난 숙제가 없어요'}</Text>
            )}
            {homeworkRequired && (
              <Choices
                label="지난 숙제 수행"
                options={['완료', '일부', '안함'] as const}
                value={homework}
                disabled={
                  submit.pending ||
                  (numericProgress && !hasPreviousHomework(lesson.previousHomework))
                }
                onChange={(value) => {
                  submit.clearError();
                  setHomework(value);
                }}
              />
            )}
          </View>
          <View style={r.section}>
            <Text style={r.label}>다음 숙제{hasBooks && required}</Text>
            <View style={r.chips}>
              {[...lesson.homeworkSuggestions, '없음', '직접'].map((value) => (
                <Chip
                  key={value}
                  label={value}
                  muted
                  selected={nextHomework === value}
                  disabled={submit.pending}
                  onPress={() => setNextHomework((current) => (current === value ? '' : value))}
                />
              ))}
            </View>
            {nextHomework === '직접' && (
              <View style={{ marginTop: 12 }}>
                <Text style={r.label}>다음 숙제 직접 입력 (선택)</Text>
                <TextInput
                  accessibilityLabel="다음 숙제 직접 입력"
                  editable={!submit.pending}
                  value={customHomework}
                  onChangeText={setCustomHomework}
                  maxLength={numericProgress ? 100 : 300}
                  placeholder="다음 숙제를 입력해주세요"
                />
              </View>
            )}
          </View>
          <View>
            <Text style={r.label}>관찰 한줄{!hasBooks && ' (선택)'}</Text>
            <TextInput
              accessibilityLabel="관찰 한줄"
              large
              editable={!submit.pending}
              value={observation}
              onChangeText={setObservation}
              maxLength={numericProgress ? 100 : 500}
              placeholder="예: 원서를 이전보다 흥미롭게 공부함"
            />
          </View>
        </ScrollView>
        <View style={r.footer}>
          <BottomDim />
          {submit.error || saveError ? (
            <View role="alert" style={s.toast}>
              <Text style={s.toastText}>{saveError ?? '다시 시도해주세요'}</Text>
            </View>
          ) : (
            <Text style={s.hint}>
              {homeworkRequired
                ? '진도 · 이해도 · 지난 숙제를 고르면 저장할 수 있어요'
                : '진도와 이해도를 고르면 저장할 수 있어요'}
            </Text>
          )}
          <ActionButton
            label={submit.error ? '다시 저장' : '저장하기'}
            disabled={!canSave}
            loading={submit.pending}
            onPress={save}
          />
        </View>
      </KeyboardAvoidingView>
      <Loading visible={submit.pending} />
      {sheet && (
        <CancellationSheet
          lesson={lesson}
          onClose={() => setSheet(false)}
          onSave={onSaveCancellation}
          blockedMessage={saveBlocked ? saveError : undefined}
          errorMessage={saveError}
          onComplete={(result) => {
            setSheet(false);
            setCompletion(result);
          }}
        />
      )}
      <Modal
        visible={discard}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setDiscard(false);
        }}
      >
        <View style={s.confirmBackdrop}>
          <View style={s.confirmCard}>
            <Text role="heading" style={s.confirmTitle}>
              입력 중인 기록을 나갈까요?
            </Text>
            <Text style={s.description}>입력한 내용은 저장되지 않아요.</Text>
            {discard && (
              <ActionButton
                label="계속 작성"
                variant="secondary"
                onPress={() => setDiscard(false)}
              />
            )}
            <ActionButton
              label="나가기"
              onPress={() => {
                setDiscard(false);
                onBack();
              }}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

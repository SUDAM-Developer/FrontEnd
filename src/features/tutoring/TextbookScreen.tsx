import { StyleSheet, View } from 'react-native';
import { TUTORING_TEXTBOOK_DRAFT, useTutoringDraft } from './TutoringDraftProvider';
import {
  MAX_TEXTBOOKS,
  endsTooEarly,
  formatClock,
  minuteSchedules,
  offTimeUnit,
  validSchedule,
} from './createModel';
import type { ExtraBook, ScheduleDraft, TextbookDraft } from './createModel';
import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { ChipSelectField, TOO_LONG_MESSAGE, TextField, isTooLong } from './FormFields';
import { TutoringFormLayout } from './TutoringFormLayout';
import type { PrefillSource } from './TutoringFormLayout';
import { TextInput } from '@/components/TextInput';
import { AddBookButton } from '@/features/session-record/AddBookButton';
import { BookEditor } from '@/features/session-record/BookEditor';
import { gap, padding, radius } from '@/styles/measurement';

const PROGRESS_UNITS = ['Unit', '단원', 'Chapter', 'Page', '회', '기타'] as const;

type ProgressUnit = (typeof PROGRESS_UNITS)[number];

// 교재 입력 카드의 단위 이름 → 서버 코드. 여기에 없는 이름은 직접 입력(CUSTOM)입니다.
const EDITOR_UNIT_CODES: Record<string, string> = {
  Unit: 'UNIT',
  단원: 'SECTION',
  페이지: 'PAGE',
  회: 'ROUND',
};

// 학생 이름과 같은 기준입니다.
const TITLE_MAX_LENGTH = 20;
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
    () => (formDrafts.get(TUTORING_TEXTBOOK_DRAFT) as TextbookDraft | undefined) ?? textbook,
  );
  const [schedules, setSchedules] = useState<ScheduleDraft[]>(() =>
    minuteSchedules(initial?.schedules ?? []),
  );
  const [title, setTitle] = useState(initial?.title ?? '');
  const [unit, setUnit] = useState<ProgressUnit | null>((initial?.unit as ProgressUnit) ?? null);
  const [otherUnit, setOtherUnit] = useState(initial?.otherUnit ?? '');
  const [currentProgress, setCurrentProgress] = useState(initial?.currentProgress ?? '');
  const [extraBooks, setExtraBooks] = useState<ExtraBook[]>(
    () => initial?.extraBooks ?? curriculumHandoff?.textbooks.slice(1) ?? [],
  );
  const [adding, setAdding] = useState(false);
  useEffect(() => {
    formDrafts.set(TUTORING_TEXTBOOK_DRAFT, {
      title,
      unit,
      otherUnit,
      currentProgress,
      schedules,
      extraBooks,
    });
  }, [formDrafts, title, unit, otherUnit, currentProgress, schedules, extraBooks]);

  const titleTooLong = isTooLong(title, TITLE_MAX_LENGTH);
  const canProceed =
    title.trim().length > 0 &&
    !titleTooLong &&
    extraBooks.every((b) => b.name.trim() && !isTooLong(b.name, TITLE_MAX_LENGTH)) &&
    unit !== null &&
    (unit !== '기타' || (otherUnit.trim().length > 0 && otherUnit.trim().length <= 5)) &&
    /^\d+$/.test(currentProgress) &&
    Number.isSafeInteger(Number(currentProgress)) &&
    schedules.length > 0 &&
    schedules.every(validSchedule);

  // 실제 입력한 교재·정규 일정을 최종 생성 요청에 전달합니다.
  const handleNext = () => {
    if (!canProceed) return;
    setTextbook({ title, unit, otherUnit, currentProgress, schedules, extraBooks });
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
        <TextField
          label="교재 (학생당 1~5권)"
          value={title}
          onChangeText={setTitle}
          errorMessage={titleTooLong ? TOO_LONG_MESSAGE : undefined}
          placeholder="교재 이름을 입력해 주세요"
          inset
        />
        {extraBooks.map((book, i) => (
          <TextInput
            key={i}
            accessibilityLabel={`교재 ${i + 2}`}
            value={book.name}
            onChangeText={(name) =>
              setExtraBooks((prev) => prev.map((b, j) => (j === i ? { ...b, name } : b)))
            }
            // 시안에 삭제 버튼이 없어, 이름을 지우고 벗어나면 목록에서 뺍니다.
            onBlur={() => setExtraBooks((prev) => prev.filter((b) => b.name.trim()))}
            errorMessage={isTooLong(book.name, TITLE_MAX_LENGTH) ? TOO_LONG_MESSAGE : undefined}
            returnKeyType="done"
            inset
          />
        ))}
        {adding ? (
          <BookEditor
            number={extraBooks.length + 2}
            disabled={false}
            cancellable={false}
            numericStart
            style={s.editor}
            onCancel={() => setAdding(false)}
            onRegister={({ name, unit: label, previousProgress }) => {
              const code = EDITOR_UNIT_CODES[label];
              setExtraBooks((prev) => [
                ...prev,
                {
                  name,
                  progressUnit: code ?? 'CUSTOM',
                  ...(code ? {} : { customUnitLabel: label }),
                  ...(previousProgress ? { startPosition: Number(previousProgress) } : {}),
                },
              ]);
              setAdding(false);
            }}
          />
        ) : extraBooks.length + 1 < MAX_TEXTBOOKS ? (
          <AddBookButton onPress={() => setAdding(true)} />
        ) : null}
      </View>
      <View style={s.unitField}>
        <ChipSelectField
          label="진도 단위"
          single
          options={PROGRESS_UNITS}
          isSelected={(u) => unit === u}
          onPress={setUnit}
          other={{ visible: unit === '기타', value: otherUnit, onChangeText: setOtherUnit }}
        />
      </View>
      <TextField
        label="지금 진도"
        required={false}
        value={currentProgress}
        onChangeText={(value) => setCurrentProgress(value.replace(/[^0-9]/g, ''))}
        keyboardType="number-pad"
        placeholder="지금 진도"
        helperText="교재 내용은 저장하지 않고, 이름과 진도 단위만 써요."
        inset
      />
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
  books: { gap: gap[16] },
  editor: {
    marginHorizontal: 0,
    marginBottom: 0,
    paddingHorizontal: padding[4],
    borderRadius: radius.medium,
  },
  // 칩 묶음의 위아래 여백을 빼서 앞뒤 간격을 시안의 20으로 맞춥니다.
  unitField: { marginVertical: -padding[8] },
});

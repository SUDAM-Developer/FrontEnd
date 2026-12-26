import { Text, View } from 'react-native';
import { TUTORING_TEXTBOOK_DRAFT, useTutoringDraft } from './TutoringDraftProvider';
import { endsTooEarly, minuteSchedules, offTimeUnit, validSchedule } from './createModel';
import type { ScheduleDraft, TextbookDraft } from './createModel';
import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { ChipSelectField, TOO_LONG_MESSAGE, TextField, isTooLong } from './FormFields';
import { TutoringFormLayout } from './TutoringFormLayout';
import type { PrefillSource } from './TutoringFormLayout';

const PROGRESS_UNITS = ['Unit', '단원', 'Chapter', 'Page', '회', '기타'] as const;

type ProgressUnit = (typeof PROGRESS_UNITS)[number];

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
  // TODO: 디자인 라벨은 "학생당 1~5권"이지만, 여러 권을 추가하는 화면이 아직 없어 한 권만 받습니다.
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
  useEffect(() => {
    formDrafts.set(TUTORING_TEXTBOOK_DRAFT, {
      title,
      unit,
      otherUnit,
      currentProgress,
      schedules,
    });
  }, [formDrafts, title, unit, otherUnit, currentProgress, schedules]);

  const titleTooLong = isTooLong(title, TITLE_MAX_LENGTH);
  const canProceed =
    title.trim().length > 0 &&
    !titleTooLong &&
    unit !== null &&
    (unit !== '기타' || (otherUnit.trim().length > 0 && otherUnit.trim().length <= 5)) &&
    /^\d+$/.test(currentProgress) &&
    Number.isSafeInteger(Number(currentProgress)) &&
    schedules.length > 0 &&
    schedules.every(validSchedule);

  // 실제 입력한 교재·정규 일정을 최종 생성 요청에 전달합니다.
  const handleNext = () => {
    if (!canProceed) return;
    setTextbook({ title, unit, otherUnit, currentProgress, schedules });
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
      {curriculumHandoff?.textbooks.slice(1).map((book, i) => (
        <Text key={i}>
          추가 교재: {book.name} · 시작 진도 {book.startPosition} (저장할 때 함께 포함돼요)
        </Text>
      ))}
      <TextField
        label="교재 (학생당 1~5권)"
        value={title}
        onChangeText={setTitle}
        errorMessage={titleTooLong ? TOO_LONG_MESSAGE : undefined}
        placeholder="교재 이름을 입력해 주세요"
      />
      <ChipSelectField
        label="진도 단위"
        single
        options={PROGRESS_UNITS}
        isSelected={(u) => unit === u}
        onPress={setUnit}
        other={{ visible: unit === '기타', value: otherUnit, onChangeText: setOtherUnit }}
      />
      <TextField
        label="지금 진도"
        required
        value={currentProgress}
        onChangeText={(value) => setCurrentProgress(value.replace(/[^0-9]/g, ''))}
        keyboardType="number-pad"
        placeholder="지금 진도"
        helperText="교재 내용은 저장하지 않고, 이름과 진도 단위만 써요."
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
            errorMessage={offTimeUnit(item.startTime) ? TIME_UNIT_MESSAGE : undefined}
            onChangeText={(value) =>
              setSchedules((prev) =>
                prev.map((v) => (v.dayOfWeek === item.dayOfWeek ? { ...v, startTime: value } : v)),
              )
            }
          />
          <TextField
            label={`${['월', '화', '수', '목', '금', '토', '일'][item.dayOfWeek - 1]}요일 종료 시간`}
            placeholder="HH:mm (예: 19:30)"
            value={item.endTime}
            errorMessage={
              offTimeUnit(item.endTime)
                ? TIME_UNIT_MESSAGE
                : endsTooEarly(item)
                  ? END_TIME_MESSAGE
                  : undefined
            }
            onChangeText={(value) =>
              setSchedules((prev) =>
                prev.map((v) => (v.dayOfWeek === item.dayOfWeek ? { ...v, endTime: value } : v)),
              )
            }
            helperText={END_TIME_MESSAGE}
          />
        </View>
      ))}
    </TutoringFormLayout>
  );
}

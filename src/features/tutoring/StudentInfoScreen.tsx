import { TUTORING_FIELD_ERRORS, matchingFieldError } from './fieldErrors';
import { TUTORING_STUDENT_DRAFT, useTutoringDraft } from './TutoringDraftProvider';
import type { StudentDraft } from './createModel';
import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { ChipSelectField, TOO_LONG_MESSAGE, TextField, isTooLong } from './FormFields';
import { TutoringFormLayout } from './TutoringFormLayout';
import type { PrefillSource } from './TutoringFormLayout';

const GRADES = ['초6', '중1', '중2', '중3', '고1', '고2', '고3', '기타'] as const;
const SUBJECTS = ['국어', '영어', '수학', '과학', '사회', '기타'] as const;

type Grade = (typeof GRADES)[number];
type Subject = (typeof SUBJECTS)[number];

// 프로필 이름과 같은 기준입니다.
const NAME_MAX_LENGTH = 10;
// '기타'에 직접 적는 학년·과목의 최대 글자 수
const OTHER_MAX_LENGTH = 10;

export type StudentInfoScreenProps = {
  /** 없으면 안내 메시지를 보여 주지 않습니다. */
  prefillSource?: PrefillSource;
};

/** T-05 과외 만들기 · 학생 정보 (2/5 단계) */
export function StudentInfoScreen({ prefillSource }: StudentInfoScreenProps) {
  const { student: saved, setStudent, formDrafts } = useTutoringDraft();
  // [다음]을 누르기 전에 뒤로 가도 입력하던 값이 남아 있게 합니다.
  const student = (formDrafts.get(TUTORING_STUDENT_DRAFT) as StudentDraft | undefined) ?? saved;
  const [name, setName] = useState(student?.name ?? '');
  const [grade, setGrade] = useState<Grade | null>((student?.grade as Grade) ?? null);
  const [otherGrade, setOtherGrade] = useState(student?.otherGrade ?? '');
  const [subjects, setSubjects] = useState<Subject[]>((student?.subjects as Subject[]) ?? []);
  const [otherSubject, setOtherSubject] = useState(student?.otherSubject ?? '');

  useEffect(() => {
    formDrafts.set(TUTORING_STUDENT_DRAFT, { name, grade, otherGrade, subjects, otherSubject });
  }, [formDrafts, name, grade, otherGrade, subjects, otherSubject]);

  const toggleSubject = (subject: Subject) =>
    setSubjects((prev) =>
      prev.includes(subject) ? prev.filter((v) => v !== subject) : [...prev, subject],
    );

  const otherSubjectSelected = subjects.includes('기타');
  const serverNameError = matchingFieldError(
    formDrafts.get(TUTORING_FIELD_ERRORS),
    'studentName',
    name,
  );
  const nameTooLong = isTooLong(name, NAME_MAX_LENGTH);
  const otherGradeTooLong = isTooLong(otherGrade, OTHER_MAX_LENGTH);
  const otherSubjectTooLong = isTooLong(otherSubject, OTHER_MAX_LENGTH);
  const canProceed =
    name.trim().length > 0 &&
    !nameTooLong &&
    !serverNameError &&
    grade !== null &&
    (grade !== '기타' || (otherGrade.trim().length > 0 && !otherGradeTooLong)) &&
    subjects.length > 0 &&
    (!otherSubjectSelected || (otherSubject.trim().length > 0 && !otherSubjectTooLong));

  // 최종 생성 전까지 입력값은 메모리에만 보관합니다.
  const handleNext = () => {
    if (!canProceed) return;
    setStudent({ name, grade, otherGrade, subjects, otherSubject });
    router.push({
      pathname: '/tutoring/textbook',
      params: prefillSource ? { source: prefillSource } : {},
    });
  };

  return (
    <TutoringFormLayout
      step={2}
      prefillSource={prefillSource}
      canProceed={canProceed}
      submitting={false}
      onNext={handleNext}
    >
      <TextField
        label="학생 이름"
        value={name}
        onChangeText={setName}
        errorMessage={nameTooLong ? TOO_LONG_MESSAGE : serverNameError}
        placeholder="학생 이름을 입력해 주세요"
      />
      <ChipSelectField
        label="학생 학년"
        single
        options={GRADES}
        isSelected={(g) => grade === g}
        onPress={setGrade}
        other={{
          visible: grade === '기타',
          value: otherGrade,
          onChangeText: setOtherGrade,
          errorMessage: otherGradeTooLong ? TOO_LONG_MESSAGE : undefined,
        }}
      />
      <ChipSelectField
        label="과목"
        hint="(복수 선택 가능)"
        options={SUBJECTS}
        isSelected={(subject) => subjects.includes(subject)}
        onPress={toggleSubject}
        other={{
          visible: otherSubjectSelected,
          value: otherSubject,
          onChangeText: setOtherSubject,
          errorMessage: otherSubjectTooLong ? TOO_LONG_MESSAGE : undefined,
        }}
      />
    </TutoringFormLayout>
  );
}

export const profileSubjects = ['국어', '영어', '수학', '과학', '사회', '기타'] as const;
export type ProfileValue = { name: string; subjects: string[] };
/** 화면 모델입니다. API 확정 후 요청 형식으로 변환합니다. */
export type SaveProfile = (profile: ProfileValue, signal: AbortSignal) => Promise<void>;
export function isValidProfileName(value: string) {
  return /^[가-힣a-zA-Z]{2,10}$/.test(value);
}

const isPreset = (subject: string) => profileSubjects.some((preset) => preset === subject);

/** 저장된 과목을 칩 선택과 '기타' 입력값으로 나눕니다. */
export function splitSubjects(subjects: string[]) {
  return {
    chips: [...new Set(subjects.map((subject) => (isPreset(subject) ? subject : '기타')))],
    other: subjects.filter((subject) => !isPreset(subject)).join(', '),
  };
}
/** 칩 선택의 '기타'를 직접 입력한 과목으로 바꿉니다. */
export const joinSubjects = (chips: string[], other: string) =>
  chips.map((subject) => (subject === '기타' ? other.trim() : subject));

export function isValidOtherSubject(value: string) {
  const length = value.trim().length;
  return length >= 1 && length <= 20;
}

export function profileNameError(value: string) {
  if (!/^[가-힣a-zA-Z]*$/.test(value)) return '이름은 한글과 영문만 입력해 주세요.';
  return isValidProfileName(value) ? undefined : '이름은 2~10자로 입력해 주세요.';
}

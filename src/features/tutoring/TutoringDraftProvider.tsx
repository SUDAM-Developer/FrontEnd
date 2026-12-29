import { TUTORING_FIELD_ERRORS, TUTORING_INVITE_INPUT } from './fieldErrors';
import type { CurriculumHandoff } from '@/apis/consultCurriculum';
import { handoffFields } from '@/features/curriculum/handoff';
import { sessionRevision, subscribeSession } from '@/apis/session';
import { loadDraft, removeDraft, saveDraft } from '@/utils/draftStorage';
import { createContext, useContext, useEffect, useState, useSyncExternalStore } from 'react';
import type { Dispatch, ReactNode, SetStateAction } from 'react';
import type { StudentDraft, TextbookDraft, SettlementDraft } from './createModel';
import type { OperationPreferences } from './operation';
type Draft = {
  curriculumHandoff: CurriculumHandoff | null;
  loadCurriculum: (value: CurriculumHandoff) => void;
  student: StudentDraft | null;
  setStudent: Dispatch<SetStateAction<StudentDraft | null>>;
  textbook: TextbookDraft | null;
  setTextbook: Dispatch<SetStateAction<TextbookDraft | null>>;
  settlement: SettlementDraft | null;
  setSettlement: Dispatch<SetStateAction<SettlementDraft | null>>;
  reset: () => void;
  /** 과외 생성 요청 동안 새로고침용 저장본을 지우고, 생성되지 않은 것이 확실하면 되살립니다. */
  forgetStored: () => void;
  keepStored: () => void;
  /** 아직 넘기지 않은 화면 입력. 뒤로 갔다 와도 남도록 메모리에만 둡니다. */
  formDrafts: Map<string, unknown>;
  operation: OperationPreferences | null;
  setOperation: Dispatch<SetStateAction<OperationPreferences | null>>;
};
export const TUTORING_STUDENT_DRAFT = 'tutoring-student';
export const TUTORING_OPERATION_DRAFT = 'tutoring-operation';
export const TUTORING_TEXTBOOK_DRAFT = 'tutoring-textbook';
export const TUTORING_SETTLEMENT_DRAFT = 'tutoring-settlement';
const TUTORING_FORM_DRAFTS = [
  TUTORING_STUDENT_DRAFT,
  TUTORING_OPERATION_DRAFT,
  TUTORING_TEXTBOOK_DRAFT,
  TUTORING_SETTLEMENT_DRAFT,
];
// [다음]으로 확정한 단계별 값. 새로고침해도 남깁니다.
const CONFIRMED = {
  handoff: 'tutoring-handoff',
  operation: 'tutoring-operation-confirmed',
  student: 'tutoring-student-confirmed',
  textbook: 'tutoring-textbook-confirmed',
  settlement: 'tutoring-settlement-confirmed',
};
function useKeptState<T>(key: string) {
  const [value, setValue] = useState<T | null>(() => loadDraft<T>(key) ?? null);
  useEffect(() => {
    if (value === null) removeDraft(key);
    else saveDraft(key, value);
  }, [key, value]);
  return [value, setValue] as const;
}
/** 입력 중인 단계 값은 저장소에도 함께 씁니다. 커리큘럼 상담 등 다른 키는 메모리에만 둡니다. */
class KeptFormDrafts extends Map<string, unknown> {
  constructor() {
    super();
    TUTORING_FORM_DRAFTS.forEach((key) => {
      const value = loadDraft(key);
      if (value !== undefined) super.set(key, value);
    });
  }
  set(key: string, value: unknown) {
    if (TUTORING_FORM_DRAFTS.includes(key)) saveDraft(key, value);
    return super.set(key, value);
  }
  delete(key: string) {
    if (TUTORING_FORM_DRAFTS.includes(key)) removeDraft(key);
    return super.delete(key);
  }
}
const Context = createContext<Draft | null>(null);
export function TutoringDraftProvider({ children }: { children: ReactNode }) {
  const revision = useSyncExternalStore(subscribeSession, sessionRevision, sessionRevision);
  return <DraftSession key={revision}>{children}</DraftSession>;
}
function DraftSession({ children }: { children: ReactNode }) {
  const [curriculumHandoff, setCurriculumHandoff] = useKeptState<CurriculumHandoff>(
    CONFIRMED.handoff,
  );
  const [operation, setOperation] = useKeptState<OperationPreferences>(CONFIRMED.operation);
  const [student, setStudent] = useKeptState<StudentDraft>(CONFIRMED.student);
  const [textbook, setTextbook] = useKeptState<TextbookDraft>(CONFIRMED.textbook);
  const [settlement, setSettlement] = useKeptState<SettlementDraft>(CONFIRMED.settlement);
  const [formDrafts] = useState<Map<string, unknown>>(() => new KeptFormDrafts());
  const clearFormDrafts = () =>
    [...TUTORING_FORM_DRAFTS, TUTORING_FIELD_ERRORS, TUTORING_INVITE_INPUT].forEach((key) =>
      formDrafts.delete(key),
    );
  // 저장 요청을 보낸 뒤 새로고침하면 중복 방지 키가 사라지므로, 결과를 알 때까지 저장본을 비웁니다.
  const forgetStored = () =>
    [...TUTORING_FORM_DRAFTS, ...Object.values(CONFIRMED)].forEach(removeDraft);
  const keepStored = () => {
    formDrafts.forEach((value, key) => formDrafts.set(key, value));
    const values = { handoff: curriculumHandoff, operation, student, textbook, settlement };
    for (const [name, value] of Object.entries(values))
      if (value) saveDraft(CONFIRMED[name as keyof typeof CONFIRMED], value);
  };
  const loadCurriculum = (value: CurriculumHandoff) => {
    const fields = handoffFields(value);
    clearFormDrafts();
    setOperation(null);
    setStudent(fields.student);
    setTextbook(fields.textbook);
    setSettlement(fields.settlement);
    setCurriculumHandoff(value);
  };
  const reset = () => {
    clearFormDrafts();
    setCurriculumHandoff(null);
    setOperation(null);
    setStudent(null);
    setTextbook(null);
    setSettlement(null);
  };
  return (
    <Context.Provider
      value={{
        curriculumHandoff,
        loadCurriculum,
        operation,
        setOperation,
        student,
        setStudent,
        textbook,
        setTextbook,
        settlement,
        setSettlement,
        reset,
        forgetStored,
        keepStored,
        formDrafts,
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useTutoringDraft() {
  const value = useContext(Context);
  if (!value) throw new Error('TutoringDraftProvider is required');
  return value;
}

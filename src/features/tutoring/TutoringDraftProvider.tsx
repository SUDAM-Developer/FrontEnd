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
// 1단계에서 확정한 운영 방식. 새로고침해도 남깁니다.
const SAVED_OPERATION = 'tutoring-operation-confirmed';
const Context = createContext<Draft | null>(null);
export function TutoringDraftProvider({ children }: { children: ReactNode }) {
  const revision = useSyncExternalStore(subscribeSession, sessionRevision, sessionRevision);
  return <DraftSession key={revision}>{children}</DraftSession>;
}
function DraftSession({ children }: { children: ReactNode }) {
  const [curriculumHandoff, setCurriculumHandoff] = useState<CurriculumHandoff | null>(null);
  const [operation, setOperation] = useState<OperationPreferences | null>(
    () => loadDraft<OperationPreferences>(SAVED_OPERATION) ?? null,
  );
  useEffect(() => {
    if (operation) saveDraft(SAVED_OPERATION, operation);
    else removeDraft(SAVED_OPERATION);
  }, [operation]);
  const [student, setStudent] = useState<StudentDraft | null>(null);
  const [textbook, setTextbook] = useState<TextbookDraft | null>(null);
  const [settlement, setSettlement] = useState<SettlementDraft | null>(null);
  const [formDrafts] = useState(() => new Map<string, unknown>());
  const clearFormDrafts = () => {
    TUTORING_FORM_DRAFTS.forEach((key) => formDrafts.delete(key));
    removeDraft(TUTORING_OPERATION_DRAFT);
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

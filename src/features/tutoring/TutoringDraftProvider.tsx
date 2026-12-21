import type { CurriculumHandoff } from '@/apis/consultCurriculum';
import { handoffFields } from '@/features/curriculum/handoff';
import { sessionRevision, subscribeSession } from '@/apis/session';
import { createContext, useContext, useState, useSyncExternalStore } from 'react';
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
const Context = createContext<Draft | null>(null);
export function TutoringDraftProvider({ children }: { children: ReactNode }) {
  const revision = useSyncExternalStore(subscribeSession, sessionRevision, sessionRevision);
  return <DraftSession key={revision}>{children}</DraftSession>;
}
function DraftSession({ children }: { children: ReactNode }) {
  const [curriculumHandoff, setCurriculumHandoff] = useState<CurriculumHandoff | null>(null);
  const [operation, setOperation] = useState<OperationPreferences | null>(null);
  const [student, setStudent] = useState<StudentDraft | null>(null);
  const [textbook, setTextbook] = useState<TextbookDraft | null>(null);
  const [settlement, setSettlement] = useState<SettlementDraft | null>(null);
  const [formDrafts] = useState(() => new Map<string, unknown>());
  const loadCurriculum = (value: CurriculumHandoff) => {
    const fields = handoffFields(value);
    formDrafts.delete(TUTORING_STUDENT_DRAFT);
    setOperation(null);
    setStudent(fields.student);
    setTextbook(fields.textbook);
    setSettlement(fields.settlement);
    setCurriculumHandoff(value);
  };
  const reset = () => {
    formDrafts.delete(TUTORING_STUDENT_DRAFT);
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

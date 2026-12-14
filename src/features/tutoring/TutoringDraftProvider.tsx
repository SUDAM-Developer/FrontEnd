import { sessionRevision, subscribeSession } from '@/apis/session';
import { createContext, useContext, useState, useSyncExternalStore } from 'react';
import type { Dispatch, ReactNode, SetStateAction } from 'react';
import type { StudentDraft, TextbookDraft, SettlementDraft } from './createModel';
import type { OperationPreferences } from './operation';
type Draft = {
  student: StudentDraft | null;
  setStudent: Dispatch<SetStateAction<StudentDraft | null>>;
  textbook: TextbookDraft | null;
  setTextbook: Dispatch<SetStateAction<TextbookDraft | null>>;
  settlement: SettlementDraft | null;
  setSettlement: Dispatch<SetStateAction<SettlementDraft | null>>;
  reset: () => void;
  operation: OperationPreferences | null;
  setOperation: Dispatch<SetStateAction<OperationPreferences | null>>;
};
const Context = createContext<Draft | null>(null);
export function TutoringDraftProvider({ children }: { children: ReactNode }) {
  const revision = useSyncExternalStore(subscribeSession, sessionRevision, sessionRevision);
  return <DraftSession key={revision}>{children}</DraftSession>;
}
function DraftSession({ children }: { children: ReactNode }) {
  const [operation, setOperation] = useState<OperationPreferences | null>(null);
  const [student, setStudent] = useState<StudentDraft | null>(null);
  const [textbook, setTextbook] = useState<TextbookDraft | null>(null);
  const [settlement, setSettlement] = useState<SettlementDraft | null>(null);
  const reset = () => {
    setOperation(null);
    setStudent(null);
    setTextbook(null);
    setSettlement(null);
  };
  return (
    <Context.Provider
      value={{
        operation,
        setOperation,
        student,
        setStudent,
        textbook,
        setTextbook,
        settlement,
        setSettlement,
        reset,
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

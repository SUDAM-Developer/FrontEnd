import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

type LocalSent = {
  /** 화면에서만 발송 완료로 처리한 리포트 id → 처리 시각(ISO) */
  sentAt: Readonly<Record<string, string>>;
  markSent: (reportId: string) => void;
};

const Context = createContext<LocalSent | null>(null);

/**
 * 카카오톡 공유(키·학부모 링크 화면)가 준비되기 전까지 쓰는 임시 상태입니다.
 * 서버에는 발송을 알리지 않고, 앱이 켜져 있는 동안 화면에서만 "발송 완료"로 보여 줍니다.
 * TODO: 카카오톡 공유가 준비되면 이 Provider와 사용처를 지웁니다.
 */
export function LocalSentProvider({ children }: { children: ReactNode }) {
  const [sentAt, setSentAt] = useState<Record<string, string>>({});
  const markSent = useCallback((reportId: string) => {
    setSentAt((prev) =>
      reportId in prev ? prev : { ...prev, [reportId]: new Date().toISOString() },
    );
  }, []);
  const value = useMemo(() => ({ sentAt, markSent }), [sentAt, markSent]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useLocalSent() {
  const value = useContext(Context);
  if (!value) throw new Error('LocalSentProvider is required');
  return value;
}

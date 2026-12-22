import { createContext, useContext } from 'react';
import type { ReactNode } from 'react';
import { getPreparation } from '@/apis/onboarding';
import { useApiResource } from '@/hooks/useApiResource';
const Context = createContext<ReturnType<
  typeof useApiResource<Awaited<ReturnType<typeof getPreparation>>>
> | null>(null);
export function PreparationProvider({ children }: { children: ReactNode }) {
  const resource = useApiResource(getPreparation, { keepData: true });
  return <Context.Provider value={resource}>{children}</Context.Provider>;
}
export function usePreparation() {
  const value = useContext(Context);
  if (!value) throw new Error('준비 상태를 불러오지 못했어요.');
  return value;
}

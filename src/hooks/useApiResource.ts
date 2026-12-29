import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { ApiError } from '@/apis/client';
import { sessionIdentity } from '@/apis/session';
export type Resource<T> =
  { status: 'loading' } | { status: 'ready'; data: T } | { status: 'error'; message: string };
export function apiMessage(error: unknown) {
  if (error instanceof ApiError && error.status === 401)
    return '로그인이 만료됐어요. 다시 로그인해 주세요.';
  if (error instanceof ApiError && error.status === 403)
    return '이 정보를 보거나 변경할 권한이 없어요. 본인의 목록에서 다시 선택해 주세요.';
  return error instanceof Error ? error.message : '연결이 불안정해요. 다시 시도해 주세요.';
}
/** 화면 재진입 시 다시 조회하며 이전 요청·늦게 도착한 응답을 폐기합니다. */
export function useApiResource<T>(
  load: (signal: AbortSignal) => Promise<T>,
  /** 같은 조회를 다시 할 때 로딩 화면으로 바꾸지 않고, 새 응답이 올 때까지 이전 내용을 둡니다. */
  { keepData = false }: { keepData?: boolean } = {},
) {
  const [state, setState] = useState<Resource<T>>({ status: 'loading' });
  const [version, setVersion] = useState(0);
  const generation = useRef(0);
  // 지금 보이는 내용이 어느 계정의 어떤 조회였는지 기억합니다.
  const loaded = useRef<{ load: typeof load; owner: string | null } | null>(null);
  useFocusEffect(
    useCallback(() => {
      const controller = new AbortController();
      const current = (generation.current = Math.max(generation.current + 1, version));
      const keep =
        keepData && loaded.current?.load === load && loaded.current.owner === sessionIdentity();
      setState((value) => (keep && value.status === 'ready' ? value : { status: 'loading' }));
      load(controller.signal)
        .then((data) => {
          if (controller.signal.aborted || current !== generation.current) return;
          loaded.current = { load, owner: sessionIdentity() };
          setState({ status: 'ready', data });
        })
        .catch((error: unknown) => {
          if (!controller.signal.aborted && current === generation.current)
            setState({ status: 'error', message: apiMessage(error) });
        });
      return () => controller.abort();
    }, [load, version, keepData]),
  );
  const retry = useCallback(() => setVersion((value) => value + 1), []);
  return { state, retry };
}

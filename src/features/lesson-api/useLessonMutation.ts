import { sessionRevision } from '@/apis/session';
import { useRef, useState } from 'react';
import { isUncertain, markUncertain } from './recovery';
import { ApiError } from '@/apis/client';
export function useLessonMutation(key = '') {
  const initial = Boolean(key && isUncertain(key));
  const warning =
    '저장 결과를 확인하지 못했어요. 다시 제출하지 말고 담당자에게 저장 여부를 확인해 주세요.';
  const [message, setMessage] = useState(initial ? warning : '');
  const [blocked, setBlocked] = useState(initial);
  const uncertain = useRef(initial);
  async function run<T>(
    action: () => Promise<T>,
    safeError?: (error: unknown) => boolean,
  ): Promise<T> {
    if (uncertain.current)
      throw new Error('다시 제출하지 말고 담당자에게 저장 여부를 확인해 주세요.');
    const owner = sessionRevision();
    setMessage('');
    try {
      return await action();
    } catch (error) {
      if (owner !== sessionRevision()) throw error;
      const safe =
        safeError?.(error) === true ||
        (error instanceof ApiError &&
          error.status >= 400 &&
          error.status < 500 &&
          ![408, 409, 429].includes(error.status));
      if (!safe) {
        uncertain.current = true;
        if (key) markUncertain(key);
        setBlocked(true);
      }
      setMessage(safe && error instanceof Error ? error.message : warning);
      throw error;
    }
  }
  function reset() {
    if (!uncertain.current) setMessage('');
  }
  return { run, message, blocked, reset };
}

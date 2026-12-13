import { useRef, useState } from 'react';
import { ApiError } from '@/apis/client';
export function useLessonMutation() {
  const [message, setMessage] = useState('');
  const [blocked, setBlocked] = useState(false);
  const uncertain = useRef(false);
  async function run<T>(action: () => Promise<T>): Promise<T> {
    if (uncertain.current) throw new Error('일정에서 저장 결과를 먼저 확인해 주세요.');
    setMessage('');
    try {
      return await action();
    } catch (error) {
      const safe =
        error instanceof ApiError &&
        error.status >= 400 &&
        error.status < 500 &&
        ![408, 409, 429].includes(error.status);
      if (!safe) {
        uncertain.current = true;
        setBlocked(true);
      }
      setMessage(
        safe
          ? error.message
          : '처리 결과를 확인하지 못했어요. 중복 저장을 막기 위해 일정에서 먼저 확인해 주세요.',
      );
      throw error;
    }
  }
  return { run, message, blocked };
}

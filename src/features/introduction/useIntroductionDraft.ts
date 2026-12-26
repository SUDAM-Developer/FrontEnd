import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { saveIntroductionDraft } from '@/apis/introduction';
import { subscribeSession } from '@/apis/session';
import { introDraftBody } from './apiModel';
import type { IntroductionInput } from './input';
import { createDraftSaver } from './draftSaver';

export function useIntroductionDraft() {
  const [status, setStatus] = useState('idle');
  const [saver] = useState(() =>
    createDraftSaver<IntroductionInput>(
      (input, signal) => saveIntroductionDraft(introDraftBody(input), signal),
      setStatus,
    ),
  );
  useEffect(() => {
    const unsubscribe = subscribeSession(() => void saver.cancel());
    return () => {
      unsubscribe();
      saver.dispose();
    };
  }, [saver]);
  useFocusEffect(
    useCallback(() => {
      saver.resume();
      return () => {
        void saver.flush();
      };
    }, [saver]),
  );
  return {
    onChange: useCallback((input: IntroductionInput) => saver.update(input), [saver]),
    cancel: saver.cancel,
    resume: saver.resume,
    flush: saver.flush,
    status,
  };
}

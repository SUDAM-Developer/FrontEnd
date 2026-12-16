import { useCallback, useRef } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';
/** 화면이 열린 동안에만 최대 30회 조회하고, 이후에는 수동 새로고침을 사용합니다. */
export function usePendingRefresh(pending: boolean, retry: () => void) {
  const count = useRef(0);
  useFocusEffect(
    useCallback(() => {
      if (!pending) return;
      const timer = setInterval(() => {
        if (count.current >= 30) {
          clearInterval(timer);
          return;
        }
        if (AppState.currentState !== 'active') return;
        count.current++;
        retry();
      }, 8000);
      return () => clearInterval(timer);
    }, [pending, retry]),
  );
}

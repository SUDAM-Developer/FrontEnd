import { useCallback, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { useApiResource } from '@/hooks/useApiResource';
import { getParentMakeup, answerParentMakeup } from '@/apis/parentMakeup';
import type { ParentMakeupAnswer, ParentMakeupData } from './makeupModel';
import { ParentMakeupScreen } from './ParentMakeupScreen';
import { ParentMakeupLoading } from './ParentMakeupLoading';
import { ParentLinkState } from './ParentLinkState';
import { View } from 'react-native';
import { s } from './styles';
export function ParentMakeupLink() {
  const params = useLocalSearchParams<{ token?: string; makeupRequestId?: string }>();
  const token = typeof params.token === 'string' ? params.token : '';
  const id = typeof params.makeupRequestId === 'string' ? params.makeupRequestId : '';
  return <Content key={`${token}:${id}`} token={token} id={id} />;
}
function Content({ token, id }: { token: string; id: string }) {
  const { state, retry } = useApiResource(
    useCallback((signal) => getParentMakeup(token, id, signal), [token, id]),
  );
  const [justConfirmed, setJustConfirmed] = useState(false);
  const [latest, setLatest] = useState<{
    source: ParentMakeupData;
    value: ParentMakeupData;
  } | null>(null);
  if (state.status !== 'ready')
    return (
      <View style={s.page}>
        <View style={s.phone}>
          {state.status === 'loading' ? (
            <ParentMakeupLoading />
          ) : (
            <ParentLinkState message={state.message} onRetry={retry} />
          )}
        </View>
      </View>
    );
  const source = state.data;
  const data = latest?.source === source ? latest.value : source;
  async function answer(value: ParentMakeupAnswer, signal: AbortSignal) {
    try {
      return await answerParentMakeup(token, id, value, signal);
    } catch (error) {
      // 중복 답변·만료·응답 유실 시 서버 상태를 다시 확인해 중복 저장을 막습니다.
      if (!signal.aborted) {
        try {
          const current = await getParentMakeup(token, id, signal);
          if (!signal.aborted) setLatest({ source, value: current });
        } catch {
          /* 재조회 실패 시 기존 선택을 유지하고 다시 시도할 수 있게 합니다. */
        }
      }
      throw error;
    }
  }
  return (
    <View style={s.page}>
      <View style={s.phone}>
        <ParentMakeupScreen
          key={`${data.status}:${data.candidates.map((v) => `${v.index}:${v.date}:${v.startTime}:${v.isExpired}`).join('|')}`}
          data={data}
          justConfirmed={latest?.source === source && justConfirmed}
          onAnswer={answer}
          onAnswered={(value) => {
            setJustConfirmed(value.status === 'SELECTED');
            setLatest({ source, value });
          }}
        />
      </View>
    </View>
  );
}

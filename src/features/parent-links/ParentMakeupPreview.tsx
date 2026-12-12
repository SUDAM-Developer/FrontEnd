import { useRef, useState } from 'react';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';
import { CAN_PREVIEW } from '@/config/review';
import { ParentMakeupScreen } from './ParentMakeupScreen';
import { ParentMakeupLoading } from './ParentMakeupLoading';
import { ParentLinkState } from './ParentLinkState';
import { parentMakeupPreviewData } from './previewData';
import type { ParentMakeupData, ParentMakeupAnswer } from './makeupModel';
import { s } from './styles';
export function ParentMakeupPreview() {
  const params = useLocalSearchParams<{ state?: string; scenario?: string }>();
  return <Content key={`${params.state ?? 'ready'}:${params.scenario ?? ''}`} {...params} />;
}
function Content({ state, scenario }: { state?: string; scenario?: string }) {
  const [data, setData] = useState<ParentMakeupData>(() => ({
    ...parentMakeupPreviewData,
    status:
      state === 'confirmed' ? 'SELECTED' : state === 'requested' ? 'OTHER_DATE_REQUESTED' : 'SENT',
    candidates: parentMakeupPreviewData.candidates.map((candidate) => ({
      ...candidate,
      isExpired: state === 'expired' || (state === 'partial' && candidate.index === 0),
    })),
  }));
  const [error, setError] = useState(state === 'error');
  const attempts = useRef(0);
  if (!CAN_PREVIEW) return <Redirect href="/home" />;
  async function answer(value: ParentMakeupAnswer, signal: AbortSignal) {
    const attempt = ++attempts.current;
    await new Promise<void>((resolve, reject) => {
      const abort = () => {
        clearTimeout(timer);
        reject(new Error('취소'));
      };
      const timer = setTimeout(() => {
        signal.removeEventListener('abort', abort);
        if (scenario === 'error' && attempt === 1) reject(new Error('확인용 저장 실패'));
        else resolve();
      }, 650);
      signal.addEventListener('abort', abort, { once: true });
    });
    return {
      ...data,
      status:
        value.choice === 'CANDIDATE' ? ('SELECTED' as const) : ('OTHER_DATE_REQUESTED' as const),
    };
  }
  return (
    <View style={s.page}>
      <View style={s.phone}>
        <Text style={s.preview}>학부모 보강 미리보기 · 실제 조회·저장·선생님 알림이 아닙니다</Text>
        {state === 'fetch-loading' ? (
          <ParentMakeupLoading />
        ) : error ? (
          <ParentLinkState
            message="보강 정보를 불러오지 못했어요."
            onRetry={() => setError(false)}
          />
        ) : (
          <ParentMakeupScreen
            data={data}
            onAnswer={answer}
            onAnswered={setData}
            initialSelection={state === 'other' ? 'other' : 1}
            cancellationReason="선생님 사정"
            externalPending={state === 'loading'}
          />
        )}
      </View>
    </View>
  );
}

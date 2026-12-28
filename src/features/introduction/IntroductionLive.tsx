import { useCallback, useState } from 'react';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import {
  getIntroduction,
  saveIntroduction,
  generateIntroduction,
  editIntroduction,
  changeIntroductionLength,
  markIntroductionCopied,
} from '@/apis/introduction';
import { getCheckout } from '@/apis/payments';
import { ApiError } from '@/apis/client';
import { useApiResource, apiMessage } from '@/hooks/useApiResource';
import { ApiState } from '@/components/ApiState';
import { useSubmission } from '@/features/session-record/useSubmission';
import { copyText } from '@/utils/copyText';
import { IntroductionInputScreen } from './IntroductionInputScreen';
import { IntroductionDiagnosisScreen } from './IntroductionDiagnosisScreen';
import { DraftScreen } from './DraftScreen';
import { IntroNotice } from './IntroNotice';
import { GeneratingOverlay } from './GenerationDialogs';
import { introInputBody, restoreIntroInput, diagnosisView, introSummary } from './apiModel';
import type { IntroResponse, IntroKey } from './apiModel';
import type { IntroductionDraft, DraftSectionKey } from './draft';
import type { IntroductionInput } from './input';
import { usePendingRefresh } from './usePendingRefresh';
import { useIntroductionDraft } from './useIntroductionDraft';
const errorCode = (error: unknown) => (error instanceof ApiError ? error.code : '');

function generationMessage(error: unknown) {
  if (errorCode(error) === 'AI503_1')
    return '입력 내용은 저장돼 있어요. 소개서를 만들지 못했으니 다시 시도해 주세요';
  return apiMessage(error);
}

/** 설정에서 연 진단·전문은 설정으로, 그 밖에는 입력 화면으로 돌아갑니다. */
function useIntroductionBack() {
  const router = useRouter();
  const { from } = useLocalSearchParams<{ from?: string }>();
  return {
    query: from === 'settings' ? '?from=settings' : '',
    back: () => router.dismissTo(from === 'settings' ? '/settings' : '/introduction/input'),
  } as const;
}

export function IntroductionEntry() {
  const { query } = useIntroductionBack();
  const { state, retry } = useApiResource(getIntroduction);
  if (state.status !== 'ready')
    return (
      <ApiState
        message={state.status === 'error' ? state.message : undefined}
        onRetry={state.status === 'error' ? retry : undefined}
      />
    );
  return (
    <Redirect
      href={
        state.data.status === 'UNLOCKED'
          ? `/introduction/full${query}`
          : state.data.status === 'NONE'
            ? `/introduction/input${query}`
            : `/introduction/diagnosis${query}`
      }
    />
  );
}
export function IntroductionInputLive() {
  const { query } = useIntroductionBack();
  const draft = useIntroductionDraft();
  const router = useRouter();
  const { state, retry } = useApiResource(getIntroduction, { keepData: true });
  const submit = useSubmission();
  const [error, setError] = useState('');
  const [generating, setGenerating] = useState(false);
  usePendingRefresh(state.status === 'ready' && state.data.aiStatus === 'PENDING', retry);
  if (state.status !== 'ready')
    return (
      <ApiState
        message={state.status === 'error' ? state.message : undefined}
        onRetry={state.status === 'error' ? retry : undefined}
      />
    );
  const data = state.data;
  if (data.aiStatus === 'PENDING')
    return (
      <IntroNotice
        message="소개서를 준비하고 있어요. 완료 후 입력을 수정할 수 있습니다."
        onRetry={retry}
        onHome={() => router.replace('/home')}
      />
    );
  const create = (input: IntroductionInput) =>
    void submit.run(
      async (signal) => {
        setError('');
        try {
          const body = introInputBody(input);
          await draft.cancel();
          if (signal.aborted) throw new Error('진단 요청을 취소했어요.');
          await saveIntroduction(body, signal);
          setGenerating(true);
          return await generateIntroduction(signal);
        } catch (e) {
          draft.resume();
          if (!signal.aborted) {
            // 이미 만드는 중이면 새로 요청하지 않고 진행 상태를 보여 줍니다.
            if (errorCode(e) === 'INTRO409_1') router.push(`/introduction/diagnosis${query}`);
            else setError(generationMessage(e));
          }
          throw e;
        } finally {
          if (!signal.aborted) setGenerating(false);
        }
      },
      (next) =>
        // 뒤로 가면 입력 화면이 그대로 남아 있도록 쌓습니다.
        router.push(
          next.status === 'UNLOCKED'
            ? `/introduction/full${query}`
            : `/introduction/diagnosis${query}`,
        ),
    );
  return (
    <>
      <IntroductionInputScreen
        apiMode
        initialInput={restoreIntroInput(data.draft ?? data.inputs)}
        onChange={draft.onChange}
        onRetryDraft={draft.status === 'error' ? () => void draft.flush() : undefined}
        savedMessage={
          draft.status === 'saving'
            ? '입력 내용을 저장하고 있어요.'
            : draft.status === 'saved'
              ? '입력 내용을 임시 저장했어요.'
              : draft.status === 'error'
                ? '임시 저장하지 못했어요. 입력을 수정하거나 다시 저장해 주세요.'
                : undefined
        }
        referenceCount={data.referenceCount === null ? null : String(data.referenceCount)}
        submitting={submit.pending}
        errorMessage={error}
        onBack={() => {
          void draft.flush().then((saved) => {
            if (saved) {
              if (router.canGoBack()) router.back();
              else router.replace(query ? '/settings' : '/home');
            }
          });
        }}
        onSubmit={create}
      />
      <GeneratingOverlay
        visible={generating}
        onCancel={() => {
          submit.cancel();
          setGenerating(false);
        }}
      />
    </>
  );
}
export function IntroductionDiagnosisLive() {
  const router = useRouter();
  const { query, back } = useIntroductionBack();
  const { state, retry } = useApiResource(
    useCallback(async (signal: AbortSignal) => {
      const [intro, checkout] = await Promise.all([
        getIntroduction(signal),
        getCheckout('BUNDLE', signal),
      ]);
      return { intro, checkout };
    }, []),
    { keepData: true },
  );
  usePendingRefresh(state.status === 'ready' && state.data.intro.aiStatus === 'PENDING', retry);
  const submit = useSubmission();
  const [error, setError] = useState('');
  const generate = () =>
    void submit.run(
      async (signal) => {
        setError('');
        try {
          return await generateIntroduction(signal);
        } catch (e) {
          if (!signal.aborted) {
            if (errorCode(e) === 'INTRO404_1') router.push(`/introduction/input${query}`);
            else if (errorCode(e) === 'INTRO409_1') retry();
            else setError(generationMessage(e));
          }
          throw e;
        }
      },
      () => retry(),
    );
  if (state.status !== 'ready')
    return (
      <IntroductionDiagnosisScreen
        resource={
          state.status === 'error'
            ? { status: 'error', message: state.message }
            : { status: 'loading' }
        }
        // 오류 화면에서는 홈으로 나갑니다. 입력 내용은 생성 전에 이미 서버에 저장돼 있습니다.
        onBack={state.status === 'error' ? () => router.dismissTo('/home') : back}
        onLater={() => router.replace('/home')}
        onRetry={retry}
        onPurchase={() => {}}
        onPaymentStatus={() => {}}
      />
    );
  const { intro, checkout } = state.data;
  if (intro.status === 'UNLOCKED') return <Redirect href={`/introduction/full${query}`} />;
  if (intro.sections.length === 0)
    return (
      <>
        <IntroNotice
          message={
            error ||
            (intro.aiStatus === 'PENDING'
              ? '소개서 내용을 준비하고 있어요.'
              : intro.aiStatus === 'FAILED'
                ? '소개서를 만들지 못했어요. 입력 정보는 유지됩니다'
                : '저장된 진단 결과가 아직 없어요.')
          }
          onRetry={retry}
          onGenerate={intro.inputs && intro.aiStatus !== 'PENDING' ? generate : undefined}
          generateLabel={intro.aiStatus === 'FAILED' || error ? '다시 시도' : '무료 진단 받기'}
          onInput={() => router.push(`/introduction/input${query}`)}
          onHome={() => router.replace('/home')}
        />
        <GeneratingOverlay visible={submit.pending} onCancel={submit.cancel} />
      </>
    );
  return (
    <>
      <IntroductionDiagnosisScreen
        onGenerate={intro.aiStatus === 'FAILED' ? generate : undefined}
        resource={{ status: 'ready', data: diagnosisView(intro, checkout.amount) }}
        paymentStatus={checkout.pendingRequestId ? 'pending' : 'unpaid'}
        notice={
          error
            ? error
            : intro.aiStatus === 'PENDING'
              ? '새 소개서를 준비하고 있어요. 현재 저장된 내용을 표시합니다.'
              : intro.aiStatus === 'FAILED'
                ? '새 생성 결과를 확인하지 못했어요. 현재 저장된 내용을 표시합니다.'
                : undefined
        }
        onBack={back}
        onLater={() => router.replace('/home')}
        onRetry={retry}
        onPurchase={() => router.push('/payment?product=BUNDLE')}
        onPaymentStatus={() =>
          checkout.pendingRequestId
            ? router.push(`/payment/status/${checkout.pendingRequestId}`)
            : retry()
        }
      />
      <GeneratingOverlay visible={submit.pending} onCancel={submit.cancel} />
    </>
  );
}
const keys: Record<IntroKey, DraftSectionKey> = {
  HEADLINE: 'headline',
  ABOUT: 'about',
  STYLE: 'method',
  FIT: 'fit',
  CURRICULUM: 'curriculum',
  CARE: 'management',
  PROOF: 'achievement',
  GUIDE: 'guide',
};
function fullDraft(v: IntroResponse): IntroductionDraft {
  return Object.fromEntries(
    Object.entries(keys).map(([key, id]) => [
      id,
      v.sections.find((s) => s.sectionKey === key)?.body ?? '',
    ]),
  ) as IntroductionDraft;
}
export function IntroductionFullLive() {
  const { state, retry } = useApiResource(getIntroduction, { keepData: true });
  const router = useRouter();
  const { query } = useIntroductionBack();
  // 전문은 홈의 '소개서 만들기'에서 열리므로, 설정에서 연 경우가 아니면 홈으로 돌아갑니다.
  const back = () => router.dismissTo(query ? '/settings' : '/home');
  const [latest, setLatest] = useState<{ source: IntroResponse; data: IntroResponse } | null>(null);
  const [version, setVersion] = useState(0);
  const [editorSource, setEditorSource] = useState<{
    source: IntroResponse;
    revision: number;
  } | null>(null);
  if (state.status === 'ready' && state.data !== editorSource?.source) {
    setEditorSource({ source: state.data, revision: (editorSource?.revision ?? 0) + 1 });
    setVersion(0);
  }
  usePendingRefresh(state.status === 'ready' && state.data.aiStatus === 'PENDING', retry);
  if (state.status !== 'ready')
    return (
      <ApiState
        message={state.status === 'error' ? state.message : undefined}
        onRetry={state.status === 'error' ? retry : undefined}
      />
    );
  const source = state.data;
  const intro = latest?.source === source ? latest.data : source;
  if (intro.status !== 'UNLOCKED') return <Redirect href={`/introduction${query}`} />;
  if (
    !intro.sections.length ||
    intro.sections.some((s) => s.isLocked) ||
    intro.aiStatus === 'PENDING'
  )
    return (
      <IntroNotice
        message={
          intro.aiStatus === 'PENDING'
            ? '소개서 내용을 준비하고 있어요.'
            : '승인된 소개서 내용이 아직 준비되지 않았어요. 임의의 초안을 표시하지 않습니다.'
        }
        onRetry={retry}
        onInput={() => router.push(`/introduction/input${query}`)}
        onHome={() => router.replace('/home')}
      />
    );
  return (
    <DraftScreen
      key={`${editorSource?.revision ?? 0}:${version}`}
      initialToast={version > 0}
      confirmRegenerate
      onRegenerate={async (signal) => {
        try {
          const next = await generateIntroduction(signal);
          if (signal.aborted) throw new Error('소개서 생성 대기를 취소했어요.');
          if (next.status !== 'UNLOCKED' || next.sections.some((s) => s.isLocked))
            throw new Error('새 초안을 확인할 수 없어요.');
          setLatest({ source, data: next });
          // 칸 상태와 AI 초안 표시를 새 응답으로 다시 시작합니다.
          setVersion((v) => v + 1);
          return fullDraft(next);
        } catch (e) {
          if (!signal.aborted) {
            if (errorCode(e) === 'INTRO404_1') router.push(`/introduction/input${query}`);
            else if (errorCode(e) === 'INTRO409_1') retry();
          }
          throw e;
        }
      }}
      initialDraft={fullDraft(intro)}
      summary={introSummary(intro)}
      initialMode={intro.lengthMode === 'SHORT' ? 'short' : 'normal'}
      typicalLength={intro.typicalLength}
      totalLength={intro.totalLength}
      sectionDefinitions={intro.sections.map((s) => ({
        key: keys[s.sectionKey],
        label: s.title,
        short: s.core,
        aiDraft: s.isAiDraft,
      }))}
      onBack={back}
      onEditInput={() => router.push(`/introduction/input${query}`)}
      initialCopied={Boolean(intro.copiedAt)}
      onSaveSection={async (key, body, signal) => {
        const code = (Object.keys(keys) as IntroKey[]).find((k) => keys[k] === key)!;
        const next = await editIntroduction(code, body, signal);
        const section = next.sections.find((s) => s.sectionKey === code);
        if (
          next.status !== 'UNLOCKED' ||
          !section ||
          section.isLocked ||
          typeof section.body !== 'string'
        )
          throw new Error('저장된 내용을 확인할 수 없어요.');
        setLatest({ source, data: next });
        return { body: section.body, isAiDraft: section.isAiDraft };
      }}
      onModeChange={async (mode, signal) => {
        const next = await changeIntroductionLength(mode === 'short' ? 'SHORT' : 'NORMAL', signal);
        if (next.status !== 'UNLOCKED' || !next.lengthMode)
          throw new Error('저장된 길이 모드를 확인할 수 없어요.');
        setLatest({ source, data: next });
        return next.lengthMode === 'SHORT' ? 'short' : 'normal';
      }}
      onCopy={async (text, signal) => {
        await copyText(text);
        try {
          const next = await markIntroductionCopied(signal);
          setLatest({ source, data: next });
        } catch {
          throw new Error('글은 복사했지만 복사 기록은 저장하지 못했어요.');
        }
      }}
    />
  );
}

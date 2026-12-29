import { lessonKey, readRecovery, saveRecovery } from './recovery';
import type { SessionRecord, SessionRecordResult } from '@/features/session-record/types';
import type { RecordForm } from './model';
import { recordCompletion, settlementCompletion } from './settlement';
import { useKakaoShare } from '@/features/sharing/useKakaoShare';
import { useCallback, useRef, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Modal, View } from 'react-native';
import { getMe } from '@/apis/auth';
import { ApiError } from '@/apis/client';
import { getStudentDetail } from '@/apis/studentDetail';
import { addLessonTextbook, cancelLesson, getRecordForm, saveLessonRecord } from '@/apis/lessons';
import { ApiState } from '@/components/ApiState';
import { ActionButton } from '@/components/ActionButton';
import { useApiResource } from '@/hooks/useApiResource';
import { SessionRecordScreen } from '@/features/session-record/SessionRecordScreen';
import { cancelCodes, lessonRef, positiveId, recordBody, toLesson, textbookInput } from './model';
import type { LessonRef } from './model';
import { useLessonMutation } from './useLessonMutation';
import { LiveMakeup } from './LiveMakeup';
type RecordParams = {
  tutoringId?: string;
  sessionId?: string;
  scheduleId?: string;
  originalDate?: string;
};
export default function LiveRecord() {
  const params = useLocalSearchParams<RecordParams>();
  return (
    <Record
      key={JSON.stringify([
        params.tutoringId,
        params.sessionId,
        params.scheduleId,
        params.originalDate,
      ])}
      params={params}
    />
  );
}
function Record({ params }: { params: RecordParams }) {
  const router = useRouter();
  const tutoringId = Number(params.tutoringId);
  const recoveryKey = `record:${lessonKey(tutoringId, { sessionId: params.sessionId, scheduleId: params.scheduleId, originalDate: params.originalDate })}`;
  type Recovery = {
    form: RecordForm;
    reference: LessonRef;
    teacher: string;
    sessionId: number;
    reportId: number | null;
    record: SessionRecord;
    result: SessionRecordResult;
  };
  const recovered = readRecovery<Recovery>(recoveryKey);
  const mutation = useLessonMutation(recoveryKey);
  const sharing = useKakaoShare();
  const { state: sharingState, retry: retrySharing } = useApiResource(
    useCallback((signal) => getStudentDetail(String(tutoringId), signal), [tutoringId]),
  );
  const parentUpdateEnabled =
    sharingState.status === 'ready' &&
    sharingState.data.settings.parentUpdateFrequency === 'EVERY_SESSION';
  const homeworkShareEnabled =
    sharingState.status === 'ready' && sharingState.data.settings.homeworkNotifyEnabled;
  const pendingBookId = useRef<number | null>(null);
  const uncertainBook = useRef(false);
  const savedSession = useRef<number | null>(recovered?.sessionId ?? null);
  const [validationError, setValidationError] = useState('');
  const reportId = useRef<number | null>(recovered?.reportId ?? null);
  const [canceled, setCanceled] = useState<{ ref: LessonRef; allowed: boolean } | null>(null);
  const [makeup, setMakeup] = useState(false);
  const { state, retry } = useApiResource(
    useCallback(
      async (signal: AbortSignal) => {
        const recovery = readRecovery<Recovery>(recoveryKey);
        if (recovery) return recovery;
        if (!positiveId(tutoringId)) throw new Error('일정에서 수업을 다시 선택해 주세요.');
        const reference = lessonRef({
          sessionId: Number(params.sessionId),
          scheduleId: Number(params.scheduleId),
          originalDate: params.originalDate,
        });
        const [form, me] = await Promise.all([
          getRecordForm(tutoringId, reference, signal),
          getMe(signal),
        ]);
        if (form.record)
          throw new Error('이미 기록된 회차예요. 일정에서 기록 수정을 선택해 주세요.');
        return { form, reference: lessonRef(form), teacher: me.name ? `${me.name} 선생님` : '' };
      },
      [tutoringId, params.sessionId, params.scheduleId, params.originalDate, recoveryKey],
    ),
  );
  const [completedForm, setCompletedForm] = useState<{
    status: 'ready';
    data: { form: RecordForm; reference: LessonRef; teacher: string };
  } | null>(null);
  const visible =
    completedForm ?? (recovered ? { status: 'ready' as const, data: recovered } : state);
  if (visible.status !== 'ready')
    return (
      <View style={{ flex: 1, padding: 24 }}>
        <ApiState
          message={state.status === 'error' ? state.message : undefined}
          onRetry={state.status === 'error' ? retry : undefined}
        />
        <ActionButton label="일정으로" onPress={() => router.replace('/schedule')} />
      </View>
    );
  const { form, reference, teacher } = visible.data;
  return (
    <>
      <SessionRecordScreen
        key={`${tutoringId}-${form.sessionDate}-${form.sessionId ?? form.scheduleId}`}
        lesson={toLesson(form, teacher)}
        initialSaved={
          recovered ? { record: recovered.record, result: recovered.result } : undefined
        }
        allowBookEditing
        onRegisterBook={async (book, signal) => {
          if (uncertainBook.current)
            throw new Error(
              '교재 저장 결과를 확인하지 못했어요. 화면을 다시 열어 등록된 교재를 확인해 주세요.',
            );
          if (pendingBookId.current === null) {
            const body = textbookInput(book);
            try {
              pendingBookId.current = await addLessonTextbook(tutoringId, body, signal);
            } catch (error) {
              if (!(
                error instanceof ApiError &&
                error.status >= 400 &&
                error.status < 500 &&
                ![408, 409, 429].includes(error.status)
              ))
                uncertainBook.current = true;
              throw error;
            }
          }
          const next = await getRecordForm(tutoringId, reference, signal);
          const created = toLesson(next, teacher).textbooks.find(
            (v) => v.id === String(pendingBookId.current),
          );
          if (!created)
            throw new Error('등록된 교재를 확인하지 못했어요. 화면을 다시 열어 주세요.');
          setCompletedForm({
            status: 'ready',
            data: { form: next, reference: lessonRef(next), teacher },
          });
          pendingBookId.current = null;
          return created;
        }}
        numericProgress
        sharingAvailable={sharingState.status === 'ready'}
        sharingUnavailableMessage={
          sharingState.status === 'error'
            ? '공유 설정을 확인하지 못했어요. 다시 확인해 주세요.'
            : '공유 설정을 불러오는 중이에요.'
        }
        onRetrySharing={sharingState.status === 'error' ? retrySharing : undefined}
        parentUpdateEnabled={parentUpdateEnabled}
        homeworkShareEnabled={homeworkShareEnabled}
        homeworkToParent
        saveBlocked={mutation.blocked}
        saveError={mutation.message || validationError || undefined}
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/schedule'))}
        onHome={() => router.replace('/home')}
        onSaveRecord={async (record, signal) => {
          mutation.reset();
          setValidationError('');
          let body;
          try {
            body = recordBody(reference, form, record);
          } catch (error) {
            setValidationError(error instanceof Error ? error.message : '입력값을 확인해 주세요.');
            throw error;
          }
          return mutation.run(async () => {
            const result = await saveLessonRecord(tutoringId, body, signal);
            const { reportId: generatedReportId, completion } = recordCompletion(result);
            setCompletedForm({ status: 'ready', data: { form, reference, teacher } });
            savedSession.current = result.sessionId;
            reportId.current = generatedReportId;
            saveRecovery(recoveryKey, {
              form,
              reference,
              teacher,
              sessionId: result.sessionId,
              reportId: reportId.current,
              record,
              result: completion,
            });
            saveRecovery(
              `record:${lessonKey(tutoringId, { sessionId: String(result.sessionId), scheduleId: undefined, originalDate: undefined })}`,
              {
                form,
                reference,
                teacher,
                sessionId: result.sessionId,
                reportId: reportId.current,
                record,
                result: completion,
              },
            );
            return completion;
          });
        }}
        onSaveCancellation={async (input, signal) =>
          mutation.run(async () => {
            const result = await cancelLesson(
              tutoringId,
              reference,
              cancelCodes[input.reason],
              signal,
            );
            if (
              !positiveId(result.sessionId) ||
              typeof result.isRecognized !== 'boolean' ||
              typeof result.canRequestMakeup !== 'boolean' ||
              !Number.isInteger(result.recognizedCount) ||
              !Number.isInteger(result.settlementSessionCount)
            )
              throw new Error('휴강 결과를 확인해 주세요.');
            const settlement = settlementCompletion(
              result.settlement,
              result.recognizedCount,
              result.settlementSessionCount,
            );
            reportId.current = settlement.reportId;
            setCompletedForm({ status: 'ready', data: { form, reference, teacher } });
            setCanceled({
              ref: { sessionId: result.sessionId },
              allowed: result.canRequestMakeup,
            });
            return {
              reason: input.reason,
              reportReady: settlement.reportReady,
              makeupUnavailableMessage: result.canRequestMakeup
                ? undefined
                : '이 회차는 현재 보강 조율이 가능하지 않아요.',
              counted: result.isRecognized,
              completedCount: result.recognizedCount,
              totalCount: result.settlementSessionCount,
              parentConsented: result.canRequestMakeup,
            };
          })
        }
        onCoordinate={() => {
          if (canceled?.allowed) setMakeup(true);
        }}
        onShare={(target) => {
          if (
            !savedSession.current ||
            (target === 'parent-summary' ? !parentUpdateEnabled : !homeworkShareEnabled)
          )
            throw new Error('공유할 수업과 알림 설정을 다시 확인해 주세요.');
          return sharing.share({
            kind: target === 'parent-summary' ? 'LESSON_UPDATE' : 'HOMEWORK',
            sourceId: savedSession.current,
            tutoringId,
          });
        }}
        onReport={() => {
          if (reportId.current) router.push(`/report/${reportId.current}`);
        }}
      />
      {sharing.dialog}
      {makeup && canceled && (
        <Modal transparent visible animationType="slide" onRequestClose={() => setMakeup(false)}>
          <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: '#0006' }}>
            <LiveMakeup
              tutoringId={tutoringId}
              reference={canceled.ref}
              studentName={form.studentName}
              date={form.sessionDate}
              time={form.startTime}
              parentAllowed={canceled.allowed}
              onClose={() => {
                setMakeup(false);
                router.replace('/schedule');
              }}
            />
          </View>
        </Modal>
      )}
    </>
  );
}

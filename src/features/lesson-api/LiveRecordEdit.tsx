import { useCallback, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getRecordForm, updateLessonRecord } from '@/apis/lessons';
import { ActionButton } from '@/components/ActionButton';
import { ApiState } from '@/components/ApiState';
import { TextInput } from '@/components/TextInput';
import { apiMessage, useApiResource } from '@/hooks/useApiResource';
import { Choices } from '@/features/session-record/Choices';
import { useSubmission } from '@/features/session-record/useSubmission';
import { s } from '@/features/session-record/styles';
import { positiveId } from './model';
import type { RecordDetail, RecordForm } from './model';

const understandingLabels = { HIGH: '상', MEDIUM: '중', LOW: '하' } as const;
const homeworkLabels = { DONE: '완료', PARTIAL: '일부', NOT_DONE: '안함' } as const;
const understandingCodes = { 상: 'HIGH', 중: 'MEDIUM', 하: 'LOW' } as const;
const homeworkCodes = { 완료: 'DONE', 일부: 'PARTIAL', 안함: 'NOT_DONE', 미평가: null } as const;

export default function LiveRecordEdit() {
  const params = useLocalSearchParams<{ tutoringId?: string; sessionId?: string }>();
  const tutoringId = Number(params.tutoringId);
  const sessionId = Number(params.sessionId);
  const router = useRouter();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/schedule'));
  const { state, retry } = useApiResource(
    useCallback(
      async (signal) => {
        if (!positiveId(tutoringId) || !positiveId(sessionId))
          throw new Error('일정에서 수정할 회차를 다시 선택해 주세요.');
        const form = await getRecordForm(tutoringId, { sessionId }, signal);
        if (form.sessionId !== sessionId || !form.record)
          throw new Error('수정할 수업 기록을 찾을 수 없어요.');
        return { form, record: form.record };
      },
      [tutoringId, sessionId],
    ),
  );
  if (state.status !== 'ready')
    return (
      <SafeAreaView style={{ flex: 1, padding: 24 }}>
        <ApiState message={state.status === 'error' ? state.message : undefined} onRetry={retry} />
        <ActionButton label="일정으로" onPress={() => router.replace('/schedule')} />
      </SafeAreaView>
    );
  return (
    <Editor
      key={sessionId}
      form={state.data.form}
      record={state.data.record}
      sessionId={sessionId}
      onBack={back}
      onSchedule={() => router.replace('/schedule')}
    />
  );
}

function Editor({
  form,
  record,
  sessionId,
  onBack,
  onSchedule,
}: {
  form: RecordForm;
  record: RecordDetail;
  sessionId: number;
  onBack: () => void;
  onSchedule: () => void;
}) {
  const [progress, setProgress] = useState(() =>
    form.textbooks.map((book) => {
      const item = record.progress.find((entry) => entry.textbookId === book.textbookId);
      return {
        textbookId: book.textbookId,
        start: item ? String(item.startPosition) : '',
        end: item ? String(item.endPosition) : '',
      };
    }),
  );
  const [understanding, setUnderstanding] = useState(understandingLabels[record.understanding]);
  const [homework, setHomework] = useState<keyof typeof homeworkCodes>(
    record.previousHomeworkResult ? homeworkLabels[record.previousHomeworkResult] : '미평가',
  );
  const [nextHomework, setNextHomework] = useState(record.nextHomework ?? '');
  const [memo, setMemo] = useState(record.observationMemo ?? '');
  const [error, setError] = useState('');
  const [saved, setSaved] = useState<{ reportRecalculated: boolean } | null>(null);
  const submit = useSubmission();
  const editable = !submit.pending && !saved;
  const hasInvalidProgress = progress.some(
    ({ start, end }) =>
      (start !== '' || end !== '') &&
      (!/^\d+$/.test(start) ||
        !/^\d+$/.test(end) ||
        Number(end) > 2147483647 ||
        Number(start) > Number(end)),
  );
  function changeProgress(id: number, field: 'start' | 'end', value: string) {
    setProgress((items) =>
      items.map((item) => (item.textbookId === id ? { ...item, [field]: value } : item)),
    );
  }
  function save() {
    if (!editable || hasInvalidProgress || nextHomework.length > 100 || memo.length > 100) return;
    setError('');
    void submit.run(async (signal) => {
      try {
        return await updateLessonRecord(
          sessionId,
          {
            progress: progress
              .filter((item) => item.start !== '')
              .map((item) => ({
                textbookId: item.textbookId,
                startPosition: Number(item.start),
                endPosition: Number(item.end),
              })),
            understanding: understandingCodes[understanding],
            previousHomeworkResult: homeworkCodes[homework],
            nextHomework: nextHomework.trim() || null,
            observationMemo: memo.trim() || null,
          },
          signal,
        );
      } catch (cause) {
        if (!signal.aborted) setError(apiMessage(cause));
        throw cause;
      }
    }, setSaved);
  }

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.phone}>
        <ScrollView
          contentContainerStyle={[s.content, { gap: 16, paddingTop: 24 }]}
          keyboardShouldPersistTaps="handled"
        >
          <Text role="heading" style={s.headerTitle}>
            수업 기록 수정
          </Text>
          <Text style={s.student}>
            {form.studentName} 학생 · {form.sessionDate} · {form.noInCycle}회차
          </Text>
          <Text style={s.label}>
            교재 진도 · 이번 회차에 기록하지 않을 교재는 두 칸을 비워 주세요.
          </Text>
          {form.textbooks.map((book, index) => (
            <View key={book.textbookId}>
              <Text style={s.label}>{book.name}</Text>
              <TextInput
                accessibilityLabel={`${book.name} 시작 진도`}
                placeholder="시작 진도"
                keyboardType="number-pad"
                value={progress[index].start}
                editable={editable}
                onChangeText={(value) => changeProgress(book.textbookId, 'start', value)}
              />
              <TextInput
                accessibilityLabel={`${book.name} 끝 진도`}
                placeholder="끝 진도"
                keyboardType="number-pad"
                value={progress[index].end}
                editable={editable}
                onChangeText={(value) => changeProgress(book.textbookId, 'end', value)}
              />
            </View>
          ))}
          {hasInvalidProgress && (
            <Text role="alert">
              시작·끝 진도를 숫자로 입력하고 끝 진도를 시작 진도 이상으로 입력해 주세요.
            </Text>
          )}
          <Text style={s.label}>이해도</Text>
          <Choices
            label="이해도"
            options={['상', '중', '하']}
            value={understanding}
            disabled={!editable}
            onChange={setUnderstanding}
          />
          <Text style={s.label}>지난 숙제</Text>
          {form.previousHomework && <Text>{form.previousHomework}</Text>}
          <Choices
            label="지난 숙제"
            options={['완료', '일부', '안함', '미평가']}
            value={homework}
            disabled={!editable}
            onChange={setHomework}
          />
          <Text style={s.label}>다음 숙제</Text>
          <TextInput
            accessibilityLabel="다음 숙제"
            value={nextHomework}
            maxLength={100}
            editable={editable}
            multiline
            onChangeText={setNextHomework}
          />
          <Text style={s.label}>관찰 메모</Text>
          <TextInput
            accessibilityLabel="관찰 메모"
            value={memo}
            maxLength={100}
            editable={editable}
            multiline
            onChangeText={setMemo}
          />
        </ScrollView>
        <View style={s.footer}>
          {error && <Text role="alert">{error}</Text>}
          {saved ? (
            <>
              <Text role="status">
                {saved.reportRecalculated
                  ? '기록을 수정했어요. 정산 리포트 코멘트를 다시 확인해 주세요.'
                  : '기록을 수정했어요.'}
              </Text>
              <ActionButton label="일정으로" onPress={onSchedule} />
            </>
          ) : (
            <>
              <ActionButton
                label="수정 저장"
                onPress={save}
                loading={submit.pending}
                disabled={
                  !editable || hasInvalidProgress || nextHomework.length > 100 || memo.length > 100
                }
              />
              <ActionButton
                label="뒤로 가기"
                variant="text"
                onPress={onBack}
                disabled={submit.pending}
              />
            </>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

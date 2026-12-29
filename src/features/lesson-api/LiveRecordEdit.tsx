import arrowBackImage from '../../../assets/images/arrow_back.svg';
import { Image } from 'expo-image';
import { useCallback, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomDim } from '@/components/BottomDim';
import { getRecordForm, updateLessonRecord } from '@/apis/lessons';
import { ActionButton } from '@/components/ActionButton';
import { ApiState } from '@/components/ApiState';
import { TextInput } from '@/components/TextInput';
import { TextbookProgressCard } from '@/components/TextbookProgressCard';
import { apiMessage, useApiResource } from '@/hooks/useApiResource';
import { Choices } from '@/features/session-record/Choices';
import { useSubmission } from '@/features/session-record/useSubmission';
import { s } from '@/features/session-record/styles';
import { r } from '@/features/session-record/recordStyles';
import {
  positiveId,
  formatRecordDate,
  hasPreviousHomework,
  homeworkResultCodes,
  validProgressValue,
} from './model';
import type { RecordDetail, RecordForm } from './model';

const understandingLabels = { HIGH: '상', MEDIUM: '중', LOW: '하' } as const;
const homeworkLabels = { DONE: '완료', PARTIAL: '일부', NOT_DONE: '안함' } as const;
const understandingCodes = { 상: 'HIGH', 중: 'MEDIUM', 하: 'LOW' } as const;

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
      onReports={() => router.push('/reports')}
    />
  );
}

function Editor({
  form,
  record,
  sessionId,
  onBack,
  onSchedule,
  onReports,
}: {
  form: RecordForm;
  record: RecordDetail;
  sessionId: number;
  onBack: () => void;
  onSchedule: () => void;
  onReports: () => void;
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
  const [homework, setHomework] = useState<keyof typeof homeworkResultCodes | null>(
    record.previousHomeworkResult ? homeworkLabels[record.previousHomeworkResult] : null,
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
      (!validProgressValue(start) || !validProgressValue(end) || Number(start) > Number(end)),
  );
  const homeworkRequired = hasPreviousHomework(form.previousHomework);
  const homeworkValid = !homeworkRequired || homework !== null;
  function changeProgress(id: number, field: 'start' | 'end', value: string) {
    setProgress((items) =>
      items.map((item) => (item.textbookId === id ? { ...item, [field]: value } : item)),
    );
  }
  function save() {
    if (
      !editable ||
      !homeworkValid ||
      hasInvalidProgress ||
      nextHomework.length > 100 ||
      memo.length > 100
    )
      return;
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
            previousHomeworkResult:
              homeworkRequired && homework ? homeworkResultCodes[homework] : null,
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
      <KeyboardAvoidingView
        style={s.phone}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={r.header}>
          <Pressable
            role="button"
            accessibilityLabel="뒤로 가기"
            disabled={submit.pending}
            onPress={onBack}
            style={r.back}
          >
            <Image source={arrowBackImage} style={r.backIcon} accessible={false} />
          </Pressable>
          <Text role="heading" style={r.headerTitle}>
            수업 기록 수정
          </Text>
        </View>
        <ScrollView
          style={s.scroll}
          contentContainerStyle={s.content}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={s.student}>{form.studentName} 학생</Text>
          <Text style={[s.lessonTitle, s.section]}>
            {formatRecordDate(form.sessionDate)}, <Text style={s.blue}>{form.noInCycle}</Text>회차
          </Text>
          <View style={s.section}>
            <Text style={s.label}>교재별 진도</Text>
            {form.textbooks.map((book, index) => (
              <TextbookProgressCard key={book.textbookId} title={book.name}>
                <View style={s.row}>
                  {(['start', 'end'] as const).map((field) => (
                    <View key={field} style={{ flex: 1 }}>
                      <Text style={s.label}>{field === 'start' ? '시작 진도' : '끝 진도'}</Text>
                      <TextInput
                        accessibilityLabel={`${book.name} ${field === 'start' ? '시작' : '끝'} 진도`}
                        placeholder={field === 'start' ? '시작 진도' : '끝 진도'}
                        keyboardType="number-pad"
                        value={progress[index][field]}
                        editable={editable}
                        onChangeText={(value) => changeProgress(book.textbookId, field, value)}
                      />
                    </View>
                  ))}
                </View>
              </TextbookProgressCard>
            ))}
            <Text style={s.hint}>기록하지 않을 교재는 두 칸을 비워 주세요</Text>
            {hasInvalidProgress && (
              <Text role="alert" style={s.warning}>
                시작·끝 진도는 0부터 2,147,483,647까지의 숫자로 입력하고 끝 진도를 시작 진도
                이상으로 입력해 주세요.
              </Text>
            )}
          </View>
          <View style={s.section}>
            <Text style={s.label}>이해도</Text>
            <Choices
              label="이해도"
              options={['상', '중', '하']}
              value={understanding}
              disabled={!editable}
              onChange={setUnderstanding}
            />
          </View>
          <View style={s.section}>
            <Text style={s.label}>지난 숙제 수행</Text>
            <Text style={s.description}>
              {homeworkRequired ? form.previousHomework : '지난 숙제가 없어요'}
            </Text>
            {homeworkRequired && (
              <Choices
                label="지난 숙제"
                options={['완료', '일부', '안함'] as const}
                value={homework}
                disabled={!editable}
                onChange={setHomework}
              />
            )}
          </View>
          {homeworkRequired && homework === null && (
            <Text role="status" style={s.hint}>
              지난 숙제 수행을 선택해 주세요.
            </Text>
          )}
          <View style={s.section}>
            <Text style={s.label}>다음 숙제</Text>
            <TextInput
              accessibilityLabel="다음 숙제"
              placeholder="다음 숙제를 입력해주세요"
              value={nextHomework}
              maxLength={100}
              editable={editable}
              multiline
              onChangeText={setNextHomework}
            />
          </View>
          <View style={s.section}>
            <Text style={s.label}>관찰 한줄 (선택)</Text>
            <TextInput
              accessibilityLabel="관찰 메모"
              placeholder="예: 원서를 이전보다 흥미롭게 공부함"
              value={memo}
              maxLength={100}
              editable={editable}
              multiline
              onChangeText={setMemo}
            />
          </View>
        </ScrollView>
        <View style={s.footer}>
          <BottomDim />
          {error ? (
            <Text role="alert" style={s.warning}>
              {error}
            </Text>
          ) : null}
          {saved ? (
            <>
              <Text role="status" style={s.savedNotice}>
                {saved.reportRecalculated
                  ? '기록을 수정했어요. 정산 리포트에서 코멘트를 확인하고 초안을 다시 만들 수 있어요.'
                  : '기록을 수정했어요'}
              </Text>
              {saved.reportRecalculated && (
                <ActionButton label="정산 리포트 목록 보기" onPress={onReports} />
              )}
              <ActionButton
                label="일정으로"
                variant={saved.reportRecalculated ? 'secondary' : 'primary'}
                onPress={onSchedule}
              />
            </>
          ) : (
            <ActionButton
              label="수정 저장"
              onPress={save}
              loading={submit.pending}
              disabled={
                !editable ||
                !homeworkValid ||
                hasInvalidProgress ||
                nextHomework.length > 100 ||
                memo.length > 100
              }
            />
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

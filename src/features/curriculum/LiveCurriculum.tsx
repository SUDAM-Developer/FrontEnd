import { useCallback, useEffect, useRef, useState } from 'react';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActionButton } from '@/components/ActionButton';
import { BackButton } from '@/components/BackButton';
import { TextInput } from '@/components/TextInput';
import { Toast } from '@/components/Toast';
import { ApiState } from '@/components/ApiState';
import { useApiResource, apiMessage } from '@/hooks/useApiResource';
import { useSubmission } from '@/features/session-record/useSubmission';
import { ApiError } from '@/apis/client';
import {
  getConsult,
  saveConsult,
  generateCurriculum,
  getCurriculum,
  editCurriculum,
  handoffCurriculum,
  linkCurriculumToTutoring,
} from '@/apis/consultCurriculum';
import { SettingsDialog } from '@/features/settings/SettingsDialog';
import { getStudentDetail } from '@/apis/studentDetail';
import { getCurriculumPasses } from '@/apis/curriculum';
import { useTutoringDraft } from '@/features/tutoring/TutoringDraftProvider';
import { useKakaoShare } from '@/features/sharing/useKakaoShare';
import { publicStyles as s } from '@/features/parent-links/PublicSections';
import { consultBody, restoreConsult, gradeCodes, subjectCodes } from './apiModel';
import type { Curriculum } from './apiModel';
import { StudentInfoScreen } from './StudentInfoScreen';
import { emptyStudentInfo, voucherStatusFor } from './input';
import type { StudentInfo } from './input';
type ConsultDraft = { info: StudentInfo; savedId?: number };
const idValue = (v: unknown) => {
  if (typeof v !== 'string' || !/^[1-9]\d*$/.test(v) || !Number.isSafeInteger(Number(v)))
    throw new Error('학생·커리큘럼 주소를 확인해 주세요.');
  return Number(v);
};
export function CurriculumInputLive() {
  const params = useLocalSearchParams<{
      consultId?: string;
      showCurriculum?: string;
      tutoringId?: string;
    }>(),
    router = useRouter(),
    submission = useSubmission();
  const [message, setMessage] = useState('');
  const { formDrafts } = useTutoringDraft();
  const draftKey = `consult:${params.consultId ?? 'new'}:${params.tutoringId ?? ''}`;
  // 뒤로 갔다 다시 들어와도 입력하던 값을 보여 줍니다. 초안을 받으면 지웁니다.
  const [restored] = useState(() => formDrafts.get(draftKey) as ConsultDraft | undefined);
  const savedId = useRef<number | undefined>(restored?.savedId);
  const latest = useRef(restored?.info);
  const keep = useCallback(
    (info: StudentInfo) => {
      latest.current = info;
      formDrafts.set(draftKey, { info, savedId: savedId.current });
    },
    [formDrafts, draftKey],
  );
  const { state, retry } = useApiResource(
    useCallback(
      async (signal: AbortSignal) => {
        const [student, passes] = await Promise.all([
          params.consultId ? getConsult(idValue(params.consultId), signal) : Promise.resolve(null),
          getCurriculumPasses(signal),
        ]);
        const tutoringId = params.tutoringId
          ? idValue(params.tutoringId)
          : student?.targetTutoringId;
        if (
          params.tutoringId &&
          student?.targetTutoringId != null &&
          student.targetTutoringId !== tutoringId
        )
          throw new Error('상담 학생과 연결할 과외를 다시 확인해 주세요.');
        const tutoring = tutoringId ? await getStudentDetail(String(tutoringId), signal) : null;
        if (tutoring && tutoring.status !== 'ACTIVE')
          throw new Error('수업 중인 과외에 커리큘럼을 연결할 수 있어요.');
        return { student, passes, tutoringId, tutoring };
      },
      [params.consultId, params.tutoringId],
    ),
  );
  if (state.status !== 'ready')
    return (
      <ApiState message={state.status === 'error' ? state.message : undefined} onRetry={retry} />
    );
  const { student, passes, tutoringId, tutoring } = state.data;
  if (!student && tutoring?.curriculum)
    return <Redirect href={`/curriculum/${tutoring.curriculum.curriculumId}`} />;
  if (!student && tutoring?.curriculumDraft)
    return (
      <Redirect
        href={`/curriculum/consult/${tutoring.curriculumDraft.consultStudentId}?showCurriculum=true`}
      />
    );
  if (params.showCurriculum === 'true' && student?.curriculumId)
    return <Redirect href={`/curriculum/${student.curriculumId}`} />;
  if (student?.readOnly)
    return (
      <SafeAreaView style={s.safe}>
        <View style={s.content}>
          <Text style={s.text}>이미 과외로 연결된 학생이에요.</Text>
          {student.curriculumId && (
            <ActionButton
              label="커리큘럼 보기"
              onPress={() => router.replace(`/curriculum/${student.curriculumId}`)}
            />
          )}
        </View>
      </SafeAreaView>
    );
  return (
    <StudentInfoScreen
      key={student?.consultStudentId ?? 'new'}
      apiMode
      // 결제 화면에서 돌아오면 다시 조회하므로, 처음 값이 아니라 마지막 입력값을 읽습니다.
      initialInfo={
        (formDrafts.get(draftKey) as ConsultDraft | undefined)?.info ??
        (student
          ? restoreConsult(student)
          : tutoring
            ? {
                ...emptyStudentInfo,
                studentName: tutoring.student.name,
                grade: (Object.keys(gradeCodes).find(
                  (label) => gradeCodes[label] === tutoring.student.gradeLevel,
                ) ?? '기타') as StudentInfo['grade'],
                subject: Object.hasOwn(subjectCodes, tutoring.student.subjectName)
                  ? (tutoring.student.subjectName as StudentInfo['subject'])
                  : null,
                other: { grade: tutoring.student.gradeOther ?? tutoring.student.gradeLabel },
              }
            : emptyStudentInfo)
      }
      onChange={keep}
      voucherStatus={voucherStatusFor(Boolean(student?.curriculumId), passes)}
      submitting={submission.pending}
      errorMessage={message}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/home'))}
      onSubmit={(info) => {
        void submission.run(
          async (signal) => {
            setMessage('');
            try {
              const existingId = student?.consultStudentId ?? savedId.current;
              const saved = await saveConsult(
                {
                  ...consultBody(info),
                  ...(tutoringId && existingId === undefined ? { tutoringId } : {}),
                },
                existingId,
                signal,
              );
              savedId.current = saved.consultStudentId;
              // 저장한 뒤 생성에 실패해도 같은 학생을 다시 저장하도록 번호를 함께 남깁니다.
              if (latest.current) keep(latest.current);
              const result = await generateCurriculum(saved.consultStudentId, signal);
              return result;
            } catch (e) {
              if (e instanceof ApiError && e.code === 'CURRICULUM402_1')
                router.push('/payment?product=CURRICULUM_PASS&notice=pass-required');
              else if (!signal.aborted) setMessage(apiMessage(e));
              throw e;
            }
          },
          (result) => {
            formDrafts.delete(draftKey);
            // 처음 만든 초안만 이용권을 씁니다. 다시 만들기는 차감하지 않습니다.
            const usedPass = !student?.curriculumId && result.aiStatus === 'DONE';
            router.replace(
              `/curriculum/${result.curriculumId}${usedPass ? '?notice=pass-used' : ''}`,
            );
          },
        );
      }}
    />
  );
}
export function CurriculumLive() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { state, retry } = useApiResource(
    useCallback((signal) => getCurriculum(idValue(id), signal), [id]),
  );
  if (state.status !== 'ready')
    return (
      <ApiState message={state.status === 'error' ? state.message : undefined} onRetry={retry} />
    );
  return <CurriculumContent key={state.data.curriculumId} initial={state.data} retry={retry} />;
}
function CurriculumContent({ initial, retry }: { initial: Curriculum; retry: () => void }) {
  const router = useRouter(),
    { notice } = useLocalSearchParams<{ notice?: string }>(),
    draft = useTutoringDraft(),
    submit = useSubmission(),
    sharing = useKakaoShare();
  const [data, setData] = useState(initial),
    [message, setMessage] = useState(''),
    [regenerateConfirm, setRegenerateConfirm] = useState(false);
  const [linkConfirm, setLinkConfirm] = useState(false);
  const [edits, setEdits] = useState<Record<number, string>>({});
  const hasUnsavedEdits = data.stages.some(
    (stage) => edits[stage.sortOrder] !== undefined && edits[stage.sortOrder] !== stage.content,
  );
  const linkController = useRef<AbortController | null>(null);
  useEffect(() => () => linkController.current?.abort(), []);
  const hideNotice = useCallback(() => router.setParams({ notice: undefined }), [router]);
  function run(task: (signal: AbortSignal) => Promise<Curriculum>) {
    void submit.run(
      async (signal) => {
        setMessage('');
        try {
          return await task(signal);
        } catch (e) {
          setMessage(apiMessage(e));
          if (e instanceof ApiError && e.code === 'CURRICULUM402_1')
            router.push('/payment?product=CURRICULUM_PASS');
          throw e;
        }
      },
      (next) => {
        setData(next);
        setEdits({});
        setRegenerateConfirm(false);
      },
    );
  }
  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <BackButton
          disabled={submit.pending}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))}
        />
        <Text role="heading" style={s.title}>
          {data.readOnly ? '커리큘럼' : '커리큘럼 초안'}
        </Text>
        <Text style={s.heading}>
          {data.studentName} · {data.gradeLabel} · {data.subjectName}
        </Text>
        <Text style={s.text}>{data.goalLine}</Text>
        <Text style={s.text}>
          {data.periodLabel} · {data.frequencyLabel}
        </Text>
        {data.isAiDraft && (
          <Text style={s.note}>생성된 초안이에요. 내용을 확인하고 필요한 부분을 고쳐 주세요.</Text>
        )}
        {data.aiStatus !== 'DONE' ? (
          <>
            <Text style={s.text}>
              {data.aiStatus === 'PENDING'
                ? '커리큘럼을 생성하고 있어요. 잠시 후 다시 조회해 주세요.'
                : '커리큘럼 생성에 실패했어요. 입력 정보는 유지돼요.'}
            </Text>
            <ActionButton label="생성 상태 다시 조회" onPress={retry} />
          </>
        ) : (
          <>
            <View style={s.card}>
              <Text role="heading" style={s.heading}>
                교재
              </Text>
              {data.textbooks.map((t) => (
                <ActionButton
                  key={t.textbookId}
                  label={`${t.name}${t.role === 'SUB' ? ' · 부교재' : t.isSelected ? ' · 주교재 선택됨' : ' · 주교재 후보'}`}
                  variant={t.isSelected ? 'primary' : 'secondary'}
                  disabled={data.readOnly || submit.pending || t.role === 'SUB'}
                  onPress={() =>
                    run((signal) =>
                      editCurriculum(data.curriculumId, { mainTextbookId: t.textbookId }, signal),
                    )
                  }
                />
              ))}
            </View>
            <View style={s.card}>
              <Text role="heading" style={s.heading}>
                기간별 계획
              </Text>
              {data.stages.map((stage) => (
                <View key={stage.sortOrder} style={{ gap: 8 }}>
                  <Text style={s.heading}>
                    {stage.periodLabel} · {stage.name}
                  </Text>
                  <Text style={s.text}>{stage.progressText}</Text>
                  <TextInput
                    accessibilityLabel={`${stage.sortOrder}단계 내용`}
                    multiline
                    value={edits[stage.sortOrder] ?? stage.content}
                    editable={!data.readOnly && !submit.pending}
                    maxLength={200}
                    onChangeText={(value) => setEdits((v) => ({ ...v, [stage.sortOrder]: value }))}
                  />
                  <ActionButton
                    label={`${stage.sortOrder}단계 수정 완료`}
                    variant="secondary"
                    disabled={
                      data.readOnly ||
                      submit.pending ||
                      !edits[stage.sortOrder]?.trim() ||
                      edits[stage.sortOrder] === stage.content
                    }
                    onPress={() =>
                      run((signal) =>
                        editCurriculum(
                          data.curriculumId,
                          {
                            stages: [
                              {
                                sortOrder: stage.sortOrder,
                                content: edits[stage.sortOrder].trim(),
                              },
                            ],
                          },
                          signal,
                        ),
                      )
                    }
                  />
                </View>
              ))}
            </View>
            <View style={s.card}>
              <Text style={s.heading}>수업 타임라인 · {data.minutesPerLesson}분</Text>
              {data.lessonStructure.map((part, i) => (
                <Text key={i} style={s.text}>
                  {part.part} · {part.minutes}분
                </Text>
              ))}
            </View>
            {data.suggestion && (
              <View style={s.card}>
                <Text style={s.heading}>수업 일정 제안</Text>
                <Text style={s.text}>
                  {data.suggestion.days.join('·')} {data.suggestion.startTime}–
                  {data.suggestion.endTime}
                </Text>
                <Text style={s.text}>
                  {data.suggestion.settlementLessons}회 ·{' '}
                  {data.suggestion.paymentTiming === 'PREPAID' ? '선불' : '후불'} · 제안 교육비{' '}
                  {data.suggestion.feeExample.toLocaleString('ko-KR')}원
                </Text>
              </View>
            )}
            {data.memoReflections.length > 0 && (
              <View style={s.card}>
                <Text style={s.heading}>상담 메모 반영</Text>
                {data.memoReflections.map((v, i) => (
                  <Text key={i} style={s.text}>
                    {v}
                  </Text>
                ))}
              </View>
            )}
          </>
        )}
        {!!message && (
          <Text role="alert" style={s.note}>
            {message}
          </Text>
        )}
        {!data.readOnly && data.aiStatus !== 'PENDING' && (
          <>
            <ActionButton
              label="학생 정보 수정"
              variant="secondary"
              disabled={submit.pending}
              onPress={() => router.push(`/curriculum/consult/${data.consultStudentId}`)}
            />
            <ActionButton
              label="다시 만들기"
              variant="secondary"
              disabled={submit.pending}
              onPress={() => setRegenerateConfirm(true)}
            />
            {regenerateConfirm && (
              <View style={s.card}>
                <Text style={s.text}>
                  다시 만들면 수정한 계획과 교재 선택이 새 결과로 바뀝니다.
                </Text>
                <ActionButton
                  label="다시 만들기 확정"
                  loading={submit.pending}
                  onPress={() => run((signal) => generateCurriculum(data.consultStudentId, signal))}
                />
                <ActionButton
                  label="다시 만들기 취소"
                  variant="text"
                  disabled={submit.pending}
                  onPress={() => setRegenerateConfirm(false)}
                />
              </View>
            )}
            {data.targetTutoringId && hasUnsavedEdits && (
              <Text style={s.note}>수정한 단계의 내용을 저장한 뒤 연결해 주세요.</Text>
            )}
            <ActionButton
              label={
                data.targetTutoringId ? '이 과외에 커리큘럼 연결' : '이 커리큘럼으로 과외 만들기'
              }
              disabled={
                submit.pending ||
                data.aiStatus !== 'DONE' ||
                (!!data.targetTutoringId && hasUnsavedEdits)
              }
              loading={submit.pending}
              onPress={() => {
                if (data.targetTutoringId) {
                  setLinkConfirm(true);
                  return;
                }
                void submit.run(
                  async (signal) => {
                    setMessage('');
                    try {
                      return await handoffCurriculum(data.curriculumId, signal);
                    } catch (e) {
                      setMessage(apiMessage(e));
                      throw e;
                    }
                  },
                  (handoff) => {
                    draft.loadCurriculum(handoff);
                    router.push('/tutoring/operation');
                  },
                );
              }}
            />
          </>
        )}
        {data.readOnly && data.tutoringId && (
          <ActionButton
            label="학부모님께 수업 계획서 다시 보내기"
            disabled={submit.pending}
            onPress={() =>
              void sharing
                .share({
                  kind: 'INVITE_RESEND',
                  tutoringId: data.tutoringId!,
                })
                .catch(() => {})
            }
          />
        )}
      </ScrollView>
      {linkConfirm && data.targetTutoringId && (
        <SettingsDialog
          title="이 과외에 커리큘럼을 연결할까요?"
          body="연결하면 학부모 링크에 수업 계획서가 표시돼요. 연결 후에는 커리큘럼을 다시 만들 수 없어요."
          onClose={() => setLinkConfirm(false)}
          onConfirm={async () => {
            const controller = new AbortController();
            linkController.current = controller;
            const next = await linkCurriculumToTutoring(
              data.curriculumId,
              data.targetTutoringId!,
              controller.signal,
            );
            if (!controller.signal.aborted) {
              setData(next);
              setEdits({});
            }
          }}
        />
      )}
      {notice === 'pass-used' && (
        <Toast message="커리큘럼 이용권을 썼어요 · 커리큘럼 초안이 나왔어요" onHide={hideNotice} />
      )}
      {sharing.dialog}
    </SafeAreaView>
  );
}

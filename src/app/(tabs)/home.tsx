import { useCallback, useRef, useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { Tabs, useFocusEffect, useRouter } from 'expo-router';
import { HomeScreen } from '@/features/home/HomeScreen';
import { getSettings } from '@/apis/users';
import { hidePreparation } from '@/apis/onboarding';
import { apiMessage, useApiResource } from '@/hooks/useApiResource';
import { handoffCurriculum } from '@/apis/consultCurriculum';
import { useTutoringDraft } from '@/features/tutoring/TutoringDraftProvider';
import { getTutoringInvited } from '@/apis/tutorings';
import { firstLesson } from '@/features/home/firstLesson';
import { ApiState } from '@/components/ApiState';
import { ActionButton } from '@/components/ActionButton';
import { enableTeacherPush } from '@/features/home/teacherPush';
import { InstallSheet } from '@/features/home/InstallSheet';
import { MakeupReselect } from '@/features/home/MakeupReselect';
import { loadHomeSummary } from '@/features/home/apiData';
import { loadUnsentShare } from '@/features/home/unsentShare';
import { useKakaoShare } from '@/features/sharing/useKakaoShare';
import { confirmShareSent } from '@/apis/shares';
import { usePreparation } from '@/features/home/PreparationProvider';
import { homeIntroductionCard, preparationView, stepIds } from '@/features/home/preparationModel';
import { lessonRef } from '@/features/lesson-api/model';
import { useSubmission } from '@/features/session-record/useSubmission';
import { semantic } from '@/styles/colors';
import { padding, gap, radius } from '@/styles/measurement';
export default function Screen() {
  const router = useRouter();
  const profile = useApiResource(
    useCallback(async (signal: AbortSignal) => {
      const result = await getSettings(signal);
      if (
        !result?.profile ||
        typeof result.profile.name !== 'string' ||
        !result.profile.name.trim() ||
        !Array.isArray(result.profile.subjects) ||
        result.profile.subjects.some((v) => typeof v?.name !== 'string' || !v.name.trim())
      )
        throw new Error('선생님 정보를 확인할 수 없어요. 다시 시도해 주세요.');
      return result;
    }, []),
    { keepData: true },
  );
  const preparation = usePreparation();
  const refreshPreparation = preparation.retry;
  const summary = useApiResource(loadHomeSummary, { keepData: true });
  const hide = useSubmission();
  const handoff = useSubmission();
  const draft = useTutoringDraft();
  const sharing = useKakaoShare();
  const openingUnsent = useRef(false);
  const [installOpen, setInstallOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [makeup, setMakeup] = useState<{ tutoringId: number; requestId: number } | null>(null);
  const openMakeupStudent = useCallback(() => {
    if (!makeup) return;
    setMakeup(null);
    router.push({ pathname: '/student/[id]', params: { id: String(makeup.tutoringId) } });
  }, [makeup, router]);
  // 홈으로 돌아올 때 서버의 준비 상태도 함께 갱신합니다. 일일 조회는 자체 focus effect로 갱신됩니다.
  useFocusEffect(
    useCallback(() => {
      refreshPreparation();
    }, [refreshPreparation]),
  );
  // 준비 네 단계를 마치고 안내를 닫기 전까지만 첫 수업을 보여 줍니다.
  const card = preparation.state.status === 'ready' ? preparation.state.data.card : null;
  const completed =
    preparation.state.status === 'ready' &&
    !preparation.state.data.tabsLocked &&
    card?.completedCount === 4 &&
    card.canHide;
  const next = summary.state.status === 'ready' ? summary.state.data.nextLesson : null;
  const nextId = completed ? next?.tutoringId : undefined;
  const invite = useApiResource(
    useCallback(
      async (signal: AbortSignal) => (nextId ? getTutoringInvited(nextId, signal) : false),
      [nextId],
    ),
    { keepData: true },
  );
  if (
    profile.state.status !== 'ready' ||
    preparation.state.status !== 'ready' ||
    summary.state.status !== 'ready'
  ) {
    const error = [profile.state, preparation.state, summary.state].find(
      (s) => s.status === 'error',
    );
    return (
      <ApiState
        message={error?.status === 'error' ? error.message : undefined}
        onRetry={
          error
            ? () => {
                profile.retry();
                preparation.retry();
                summary.retry();
              }
            : undefined
        }
      />
    );
  }
  const me = profile.state.data.profile;
  const onboarding = preparation.state.data;
  const daily = summary.state.data;
  const subjects = me.subjects.map((s) => s.name);
  const dateLabel = new Intl.DateTimeFormat('ko-KR', {
    month: 'long',
    day: 'numeric',
    weekday: 'long',
    timeZone: 'Asia/Seoul',
  }).format(new Date(`${daily.date}T00:00:00+09:00`));
  const unsentList = () => router.push('/settings/sent-records?status=unsent');
  // 가장 오래된 카드의 카톡 공유 창을 바로 엽니다.
  const reopenUnsent = async (task: (typeof daily.tasks)[number]) => {
    if (openingUnsent.current) return;
    openingUnsent.current = true;
    const unsent = task.unsent!;
    try {
      const options = await loadUnsentShare(unsent, task.count ?? 0).catch(() => null);
      if (!options) return unsentList();
      await sharing.share(options);
      // 새로 보낸 것과 같은 안내라 처음 기록도 보냄으로 바꿉니다.
      await confirmShareSent(unsent.shareId);
    } catch {
      /* 닫거나 실패하면 '안 보낸 카톡'에 그대로 남습니다. */
    } finally {
      openingUnsent.current = false;
      summary.retry();
    }
  };
  const openFromCurriculum = (curriculumId: number) => {
    // 이미 불러온 커리큘럼이면 고치던 값을 그대로 둡니다.
    if (draft.curriculumHandoff?.curriculumId === curriculumId) {
      router.push('/tutoring/operation');
      return;
    }
    void handoff.run(
      async (signal) => {
        try {
          return await handoffCurriculum(curriculumId, signal);
        } catch (e) {
          if (!signal.aborted) setNotice(apiMessage(e));
          throw e;
        }
      },
      (value) => {
        draft.loadCurriculum(value);
        router.push('/tutoring/operation');
      },
    );
  };
  return (
    <>
      <Tabs.Screen options={{ headerShown: false }} />
      <HomeScreen
        data={{
          teacherLabel: `${me.name} 선생님${subjects.length ? ` · ${subjects.join(' · ')}` : ''}`,
          dateLabel,
          lessons: daily.lessons ?? [],
          scheduleAvailable: daily.lessons !== null,
          tasks: daily.tasks,
        }}
        firstTutoring={onboarding.tabsLocked}
        preparation={preparationView(onboarding)}
        introductionCard={homeIntroductionCard(onboarding)}
        preparationVisible={onboarding.card !== null}
        completion={
          completed
            ? {
                firstLesson: firstLesson(
                  daily.nextLesson,
                  invite.state.status === 'ready' && invite.state.data,
                ),
              }
            : undefined
        }
        onHidePreparation={() =>
          void hide.run(
            (signal) => hidePreparation(signal),
            () => preparation.retry(),
          )
        }
        hidingPreparation={hide.pending}
        preparationError={
          hide.error ? '준비 카드를 숨기지 못했어요. 다시 시도해 주세요.' : undefined
        }
        scheduleError={daily.scheduleError}
        taskError={
          daily.taskErrors.length
            ? `${daily.taskErrors.join('·')} 건수를 확인하지 못했어요. 확인하지 못한 값은 -로 표시합니다.`
            : undefined
        }
        onRetryData={summary.retry}
        onPreparationStep={(step) => {
          const target = onboarding.card?.steps.find((s) => stepIds[s.stepNo - 1] === step)?.target;
          // '과외 만들기'는 커리큘럼이 있으면 그 내용을 채운 과외 만들기(T-04)로 바로 갑니다.
          // '소개서 만들기'는 서버 상태에 따라 진단 전 입력(T-24), 진단 후 진단(T-30), 승인 후 전문(T-25)입니다.
          if (step === 'introduction') router.push('/introduction');
          else if (step === 'tutoring' && target?.curriculumId)
            openFromCurriculum(target.curriculumId);
          else if (target?.screen === 'STUDENT_TAB') router.push('/students');
          else if (target?.screen === 'STUDENT_INFO')
            router.push(
              target.consultStudentId
                ? `/curriculum/consult/${target.consultStudentId}`
                : '/curriculum/input',
            );
          else if (
            target?.screen === 'CURRICULUM' ||
            target?.screen === 'TUTORING_FROM_CURRICULUM'
          ) {
            if (target.curriculumId) router.push(`/curriculum/${target.curriculumId}`);
            else if (target.consultStudentId)
              router.push(`/curriculum/consult/${target.consultStudentId}?showCurriculum=true`);
            else setNotice('연결할 상담 학생 정보가 없어요. 준비 상태를 다시 불러와 주세요.');
          } else if (!target && step === 'tutoring') router.push('/tutoring/operation');
          else setNotice('이동할 준비 단계를 확인할 수 없어요. 다시 불러와 주세요.');
        }}
        // 승인 대기 카드는 결제 화면을 거쳐 입금 확인(T-32)으로 갑니다. 그 밖에는 서버 상태를 따릅니다.
        onIntroductionCard={() =>
          router.push(
            onboarding.introCard?.state === 'PENDING' ? '/payment?product=BUNDLE' : '/introduction',
          )
        }
        onDirectTutoring={() => {
          // 앞에서 불러온 커리큘럼 값이 '커리큘럼 없이' 만드는 과외에 섞이지 않게 비웁니다.
          if (draft.curriculumHandoff) draft.reset();
          router.push('/tutoring/operation');
        }}
        onStudents={() => router.push('/students')}
        onProfile={() => router.push('/settings')}
        onRecord={(lesson) => {
          if (!lesson.source || !lesson.recordable) return;
          try {
            const ref = lessonRef(lesson.source);
            router.push({
              pathname: '/session-record',
              params: {
                tutoringId: String(lesson.source.tutoringId),
                ...Object.fromEntries(Object.entries(ref).map(([k, v]) => [k, String(v)])),
              },
            });
          } catch {
            setNotice('수업 정보를 확인할 수 없어요. 오늘 수업을 다시 불러와 주세요.');
          }
        }}
        onInstallInfo={() => setInstallOpen(true)}
        onTask={(task) => {
          // 0건이어도 해당 화면에 들어가 내역을 확인할 수 있습니다.
          if (task.id === 'income') router.push('/income');
          else if (task.id === 'reports') router.push('/reports');
          else if (task.id === 'records') router.push('/schedule');
          else if (task.id === 'makeup') {
            if (task.tutoringId && task.makeupRequestId)
              setMakeup({ tutoringId: task.tutoringId, requestId: task.makeupRequestId });
            else router.push('/schedule');
          } else if (task.id === 'messages' && task.unsent) void reopenUnsent(task);
          else unsentList();
        }}
      />
      {sharing.dialog}
      {makeup && (
        <MakeupReselect
          {...makeup}
          onFallback={openMakeupStudent}
          onClose={() => {
            setMakeup(null);
            summary.retry();
          }}
        />
      )}
      {installOpen && (
        <InstallSheet
          onClose={() => setInstallOpen(false)}
          onAllow={() => {
            void enableTeacherPush()
              .then(() => setNotice('이 기기의 알림을 켰어요.'))
              .catch((error: unknown) => setNotice(apiMessage(error)));
          }}
        />
      )}
      <Modal
        visible={notice !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setNotice(null)}
      >
        <View style={s.overlay}>
          <View style={s.dialog}>
            <Text role="heading" style={s.title}>
              안내
            </Text>
            <Text style={s.body}>{notice}</Text>
            <ActionButton label="확인" onPress={() => setNotice(null)} />
          </View>
        </View>
      </Modal>
    </>
  );
}
const s = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: semantic.surface.scrim,
    alignItems: 'center',
    justifyContent: 'center',
    padding: padding[24],
  },
  dialog: {
    width: '100%',
    maxWidth: 342,
    padding: padding[24],
    backgroundColor: semantic.surface.input,
    borderRadius: radius.large,
  },
  title: { fontSize: 18, fontWeight: '700', marginBottom: gap[12] },
  body: { fontSize: 14, lineHeight: 22, marginBottom: gap[24] },
});

import { useTutoringDraft } from '@/features/tutoring/TutoringDraftProvider';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActionButton } from '@/components/ActionButton';
import { AppGraphic } from '@/components/AppGraphic';
import { SettingsDialog } from '@/features/settings/SettingsDialog';
import { StartTutoringSheet } from './StartTutoringSheet';
import { DraftCard, StudentCard } from './StudentCards';
import { s } from './styles';
import type { StudentDraft, StudentGrouping, StudentsData, StudentsState } from './types';
import addIcon from '../../../assets/images/add_24.svg';

type Props = {
  onDeleteDraft?: (id: string) => Promise<void>;
  state: StudentsState;
  onRetry?: () => void;
  grouping?: StudentGrouping;
  onOpenStudent?: (id: string) => void;
  onContinueDraft?: (id: string) => void;
};

function Section({
  title,
  draft = false,
  grouping,
  children,
}: {
  title: string;
  draft?: boolean;
  grouping: StudentGrouping;
  children: ReactNode;
}) {
  return (
    <View style={[s.section, grouping === 'status' && s.sectionByStatus]}>
      <Text role="heading" style={[s.sectionTitle, draft && s.draftTitle]}>
        {title}
      </Text>
      {children}
    </View>
  );
}

function draftSections(drafts: StudentDraft[], grouping: StudentGrouping) {
  if (grouping === 'origin') return [{ title: '신규 학생', drafts }];
  const approved = drafts.filter((draft) => draft.status === 'approved');
  const waiting = drafts.filter((draft) => draft.status !== 'approved');
  return [
    { title: `승인 대기 ${waiting.length}`, drafts: waiting },
    { title: `승인 완료 ${approved.length}`, drafts: approved },
  ].filter((section) => section.drafts.length > 0);
}

function StudentList({
  data,
  grouping,
  onOpenStudent,
  onContinueDraft,
  onSelectDraftToDelete,
}: {
  data: StudentsData;
  onSelectDraftToDelete?: (draft: StudentDraft) => void;
  grouping: StudentGrouping;
  onOpenStudent?: (id: string) => void;
  onContinueDraft?: (id: string) => void;
}) {
  const { drafts, students } = data;
  const hasDrafts = drafts.length > 0;
  // 저장해 둔 과외가 없으면 나눌 대상이 없으므로 "수업 중"으로 표시합니다. (Figma 2101:29406)
  const studentsTitle =
    grouping === 'status' ? `수업 중 ${students.length}` : hasDrafts ? '기존 학생' : '수업 중';
  return (
    <>
      {hasDrafts && (
        <View style={[s.area, grouping === 'status' && s.areaByStatus]}>
          {draftSections(drafts, grouping).map((section) => (
            <Section key={section.title} title={section.title} draft grouping={grouping}>
              {section.drafts.map((draft) => (
                <DraftCard
                  key={draft.id}
                  draft={draft}
                  onDelete={onSelectDraftToDelete && (() => onSelectDraftToDelete(draft))}
                  onContinue={() =>
                    onContinueDraft ? onContinueDraft(draft.id) : router.push('/tutoring/invite')
                  }
                />
              ))}
            </Section>
          ))}
        </View>
      )}
      {hasDrafts && students.length > 0 && <View style={s.divider} />}
      {students.length > 0 && (
        <View style={s.area}>
          <Section title={studentsTitle} grouping={grouping}>
            {students.map((student) => (
              <StudentCard
                key={student.id}
                student={student}
                onOpen={onOpenStudent ? () => onOpenStudent(student.id) : undefined}
              />
            ))}
          </Section>
        </View>
      )}
    </>
  );
}

/** T-16 학생 목록 */
export function StudentsScreen({
  state,
  onRetry,
  onOpenStudent,
  onContinueDraft,
  onDeleteDraft,
  grouping = 'origin',
}: Props) {
  const draft = useTutoringDraft();
  const [deleting, setDeleting] = useState<StudentDraft | null>(null);
  const [startOpen, setStartOpen] = useState(false);
  const empty =
    state.status === 'ready' &&
    !state.data.draftError &&
    state.data.drafts.length + state.data.students.length === 0;
  return (
    <SafeAreaView edges={['top']} style={s.safe}>
      <View style={s.phone}>
        <View style={s.header}>
          <View style={s.icon} />
          <Text role="heading" style={s.title}>
            학생
          </Text>
          <Pressable
            role="button"
            accessibilityLabel="과외 만들기"
            hitSlop={10}
            onPress={() => setStartOpen(true)}
          >
            <Image source={addIcon} style={s.icon} loading="eager" aria-hidden />
          </Pressable>
        </View>
        <ScrollView style={s.scroll} contentContainerStyle={s.content}>
          {state.status === 'loading' ? (
            <View
              role="progressbar"
              accessibilityLabel="학생 목록 불러오는 중"
              aria-busy
              style={[s.area, s.section]}
            >
              <View style={s.skeletonCard} />
              <View style={s.skeletonCard} />
              <View style={s.skeletonCard} />
            </View>
          ) : state.status === 'error' ? (
            <View style={s.area}>
              <View style={s.error}>
                <Text role="alert" style={s.errorText}>
                  {state.message}
                </Text>
                {onRetry && <ActionButton label="다시 시도" onPress={onRetry} />}
              </View>
            </View>
          ) : empty ? (
            // TODO: 빈 상태는 시안이 없어 공통 그래픽으로 구성했습니다.
            <View style={s.empty}>
              <AppGraphic name="nothingFound" />
              <Text role="heading" style={s.emptyTitle}>
                아직 학생이 없어요
              </Text>
              <Text style={s.emptyText}>과외를 만들면 학생이 표시돼요.</Text>
            </View>
          ) : (
            <>
              {state.data.draftError && (
                <View style={s.area}>
                  <Text role="alert" style={s.errorText}>
                    저장해 둔 과외를 확인하지 못했어요. {state.data.draftError}
                  </Text>
                  {onRetry && (
                    <ActionButton label="저장본 다시 조회" variant="secondary" onPress={onRetry} />
                  )}
                </View>
              )}
              <StudentList
                data={state.data}
                grouping={grouping}
                onOpenStudent={onOpenStudent}
                onContinueDraft={onContinueDraft}
                onSelectDraftToDelete={onDeleteDraft ? setDeleting : undefined}
              />
            </>
          )}
        </ScrollView>
      </View>
      {deleting && onDeleteDraft && (
        <SettingsDialog
          title="저장해 둔 과외를 지울까요?"
          body={`${deleting.studentName} 학생의 저장된 과외 정보가 삭제돼요. 이미 요청한 구독 결제는 그대로 진행돼요.`}
          onConfirm={() => onDeleteDraft(deleting.id)}
          onClose={() => setDeleting(null)}
        />
      )}
      {startOpen && (
        <StartTutoringSheet
          onClose={() => setStartOpen(false)}
          onCreate={() => {
            // 입력하던 값은 남기고, 커리큘럼에서 넘겨받은 값만 비웁니다.
            if (draft.curriculumHandoff) draft.reset();
            router.push('/tutoring/operation');
          }}
        />
      )}
    </SafeAreaView>
  );
}

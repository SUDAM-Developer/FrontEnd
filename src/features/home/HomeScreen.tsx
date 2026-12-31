import { useInstallGuidance, dismissInstallGuidance } from './installGuidance';
import { IntroductionDiagnosisCard } from '@/components/IntroductionDiagnosisCard';
import type { homeIntroductionCard } from './preparationModel';
import { useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import { Image } from 'expo-image';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActionButton } from '@/components/ActionButton';
import logo from '../../../assets/images/home-logo.svg';
import installArt from '../../../assets/images/home-install-art.svg';
import type { HomeData, HomeLesson, HomeTask } from './types';
import { s } from './styles';
import { HomeLoading } from './HomeLoading';
import { FirstTutoring } from './FirstTutoring';
import { PreparationComplete } from './PreparationComplete';
import type { FirstLesson } from './firstLesson';
import { knownTaskTotal } from './apiData';
import type { PreparationStep, PreparationState } from './preparation';
import { AppGraphic } from '@/components/AppGraphic';

type Props = {
  data: HomeData;
  loading?: boolean;
  firstTutoring?: boolean;
  preparation?: PreparationState;
  introductionCard?: ReturnType<typeof homeIntroductionCard>;
  /** 네 단계를 마친 뒤의 안내. 넘기면 준비 카드 대신 보여 줍니다. */
  completion?: { firstLesson: FirstLesson | null };
  preparationVisible?: boolean;
  onHidePreparation?: () => void;
  hidingPreparation?: boolean;
  preparationError?: string;
  scheduleError?: string;
  taskError?: string;
  onRetryData?: () => void;
  onPreparationStep: (step: PreparationStep) => void;
  onIntroductionCard: () => void;
  onDirectTutoring?: () => void;
  onStudents: () => void;
  onProfile: () => void;
  onRecord: (lesson: HomeLesson) => void;
  onTask: (task: HomeTask) => void;
  onInstallInfo: () => void;
};
export function HomeScreen({
  data,
  loading = false,
  firstTutoring = false,
  preparation,
  introductionCard,
  completion,
  preparationVisible = firstTutoring,
  onHidePreparation,
  hidingPreparation,
  preparationError,
  scheduleError,
  taskError,
  onRetryData,
  onPreparationStep,
  onIntroductionCard,
  onDirectTutoring,
  onStudents,
  onProfile,
  onRecord,
  onTask,
  onInstallInfo,
}: Props) {
  const bannerVisible = useInstallGuidance();
  const [activeIndex, setActiveIndex] = useState(0);
  const [cardWidth, setCardWidth] = useState(342);
  const cardStride = cardWidth + 16;
  const carousel = useRef<ComponentRef<typeof ScrollView>>(null);
  const todoCount = knownTaskTotal(data.tasks);
  return (
    <SafeAreaView edges={['top']} style={s.safe}>
      <View style={s.header}>
        <Image source={logo} style={s.logo} contentFit="contain" accessibilityLabel="SUDAM" />
        <Pressable
          role="button"
          accessibilityLabel="프로필 및 설정"
          onPress={onProfile}
          style={s.profile}
        >
          <Text numberOfLines={1} style={s.profileText}>
            {data.teacherLabel}
          </Text>
        </Pressable>
      </View>
      {loading ? (
        <HomeLoading data={data} />
      ) : (
        <ScrollView contentContainerStyle={s.content}>
          {bannerVisible && !firstTutoring && (
            <View style={s.banner}>
              <Pressable
                role="button"
                accessibilityLabel="홈 화면 추가 및 알림 안내"
                onPress={onInstallInfo}
                style={s.bannerBody}
              >
                <Image source={installArt} style={s.art} contentFit="contain" accessible={false} />
                <View style={s.bannerCopy}>
                  <Text style={s.bannerTitle}>홈 화면에 추가하고 알림 받기</Text>
                  <Text style={s.bannerText}>
                    수업이 끝나면 기록 알림,{'\n'}입금 · 보강 답이 오면 바로 알려드려요
                  </Text>
                </View>
              </Pressable>
              <Pressable
                role="button"
                accessibilityLabel="홈 화면 추가 안내 닫기"
                onPress={dismissInstallGuidance}
                style={s.close}
              >
                <Text style={s.closeText}>×</Text>
              </Pressable>
            </View>
          )}
          {introductionCard && !(preparationVisible && !completion && firstTutoring) && (
            <View style={s.section}>
              <IntroductionDiagnosisCard
                status={introductionCard.status}
                description={introductionCard.description}
                onPress={onIntroductionCard}
              />
            </View>
          )}
          {completion && onHidePreparation && (
            <PreparationComplete
              firstLesson={completion.firstLesson}
              onHide={onHidePreparation}
              hiding={hidingPreparation}
              errorMessage={preparationError}
            />
          )}
          {preparationVisible && !completion && (
            <FirstTutoring
              onStep={onPreparationStep}
              onIntroductionCard={onIntroductionCard}
              onDirectTutoring={onDirectTutoring}
              preparation={preparation}
              showIntro={firstTutoring}
              onHide={onHidePreparation}
              hiding={hidingPreparation}
              errorMessage={preparationError}
            />
          )}
          {firstTutoring && !preparationVisible && (
            <View style={s.section}>
              <Text style={s.sectionTitle}>첫 과외를 준비하고 있어요</Text>
              <ActionButton label="과외 만들기" onPress={() => onPreparationStep('tutoring')} />
            </View>
          )}
          {!firstTutoring && (
            <View style={s.section}>
              <View style={s.sectionHeader}>
                <Text style={s.sectionTitle}>{data.dateLabel}</Text>
                {!completion && (
                  <Text style={s.sectionCount}>
                    {data.scheduleAvailable === false ? '-' : data.lessons.length}
                  </Text>
                )}
              </View>
              {data.scheduleAvailable !== false && data.lessons.length > 0 && (
                <View
                  style={s.carouselViewport}
                  onLayout={(event) =>
                    setCardWidth(Math.max(1, event.nativeEvent.layout.width - 24))
                  }
                >
                  <ScrollView
                    ref={carousel}
                    horizontal
                    pagingEnabled
                    contentContainerStyle={s.carouselContent}
                    showsHorizontalScrollIndicator={false}
                    scrollEventThrottle={16}
                    onScroll={(event) => {
                      const index = Math.round(event.nativeEvent.contentOffset.x / cardStride);
                      setActiveIndex(Math.max(0, Math.min(data.lessons.length - 1, index)));
                    }}
                  >
                    {data.lessons.map((lesson) => (
                      <View
                        key={lesson.id}
                        style={[s.lesson, { width: cardWidth, marginRight: 16 }]}
                      >
                        <Text style={s.session}>
                          {lesson.sessionNumber === null
                            ? '회차 확인 필요'
                            : `오늘 ${lesson.sessionNumber}회차`}
                          {lesson.statusLabel ? ` · ${lesson.statusLabel}` : ''}
                        </Text>
                        <View style={s.lessonRow}>
                          <View style={s.lessonInfo}>
                            <View style={s.studentRow}>
                              <Text style={s.student}>{lesson.studentName}</Text>
                              <Text style={s.description}>{lesson.description}</Text>
                            </View>
                            <Text style={s.schedule}>{lesson.schedule}</Text>
                            {lesson.timeLabel && (
                              <Text style={s.description}>{lesson.timeLabel}</Text>
                            )}
                          </View>
                          <ActionButton
                            label={
                              lesson.recordable === false && lesson.statusLabel
                                ? lesson.statusLabel
                                : '기록하기'
                            }
                            disabled={lesson.recordable === false}
                            size="S"
                            onPress={() => onRecord(lesson)}
                          />
                        </View>
                        <View
                          style={s.progress}
                          accessibilityLabel={`완료 ${lesson.completedCount}/${lesson.totalCount}회차`}
                        >
                          {Array.from({ length: lesson.totalCount }, (_, i) => (
                            <View
                              key={i}
                              style={[s.segment, i < lesson.completedCount && s.segmentFilled]}
                            />
                          ))}
                        </View>
                        <Text style={s.progressText}>
                          {lesson.progressNote ??
                            `오늘 기록하면 정산 ${Math.min(lesson.completedCount + 1, lesson.totalCount)}/${lesson.totalCount}회차가 돼요`}
                        </Text>
                      </View>
                    ))}
                  </ScrollView>
                </View>
              )}
              {data.scheduleAvailable === false && (
                <View style={[s.tasks, { padding: 20, gap: 8 }]}>
                  <Text style={s.taskLabel}>수업 일정은 아직 확인할 수 없어요</Text>
                  <Text style={s.description}>
                    {scheduleError ??
                      '일정을 불러오지 못했어요. 등록된 수업이 없다는 뜻은 아니에요.'}
                  </Text>
                  {onRetryData && (
                    <ActionButton label="오늘 수업 다시 불러오기" onPress={onRetryData} />
                  )}
                </View>
              )}
              {completion && data.scheduleAvailable !== false && data.lessons.length === 0 && (
                <View style={s.completedEmptyCard}>
                  <Text style={s.completedEmptyLabel}>오늘은 수업이 없어요</Text>
                  <AppGraphic name="calendar" style={s.emptyArt} />
                </View>
              )}
              {!completion && data.scheduleAvailable !== false && data.lessons.length === 0 && (
                <View style={s.emptyCard}>
                  <AppGraphic name="noLesson" style={s.emptyArt} />
                  <Text style={s.emptyLabel}>오늘은 수업이 없어요</Text>
                  <View style={s.studentsButton}>
                    <ActionButton
                      label="학생 목록 바로가기"
                      size="M"
                      fullWidth
                      onPress={onStudents}
                    />
                  </View>
                </View>
              )}
              {data.scheduleAvailable !== false && data.lessons.length > 0 && (
                <View style={s.dots}>
                  {data.lessons.map((lesson, index) => (
                    <Pressable
                      key={lesson.id}
                      role="button"
                      accessibilityLabel={`${index + 1}번째 수업 보기`}
                      accessibilityState={{ selected: activeIndex === index }}
                      style={s.dotTarget}
                      onPress={() => {
                        setActiveIndex(index);
                        carousel.current?.scrollTo({ x: cardStride * index, animated: true });
                      }}
                    >
                      <View style={[s.dot, activeIndex === index && s.activeDot]} />
                    </Pressable>
                  ))}
                </View>
              )}
              <View
                style={[
                  s.sectionHeader,
                  s.tasksHeader,
                  data.lessons.length === 0 && s.emptyTasksHeader,
                ]}
              >
                <Text style={s.sectionTitle}>할 일</Text>
                <Text style={s.sectionCount}>{todoCount ?? '-'}</Text>
              </View>
              <View style={s.tasks}>
                {data.tasks.map((task, index) => (
                  <Pressable
                    key={task.id}
                    role="button"
                    accessibilityLabel={
                      task.count === null
                        ? `${task.label} 건수 확인 불가`
                        : `${task.label} ${task.count}건`
                    }
                    onPress={() => onTask(task)}
                    style={[s.task, index > 0 && s.taskBorder]}
                  >
                    <Text style={s.taskLabel}>{task.label}</Text>
                    <Text
                      style={[
                        s.taskCount,
                        !!task.count && s.taskCountActive,
                        !!task.count && task.id === 'messages' && s.taskCountMessage,
                      ]}
                    >
                      {task.count === null ? '-' : `${task.count}건`}
                    </Text>
                  </Pressable>
                ))}
              </View>
              {taskError && (
                <View style={s.tasks}>
                  <Text role="alert" style={s.description}>
                    {taskError}
                  </Text>
                  {onRetryData && (
                    <ActionButton label="할 일 다시 불러오기" onPress={onRetryData} />
                  )}
                </View>
              )}
            </View>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

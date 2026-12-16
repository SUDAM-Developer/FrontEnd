import { useEffect, useRef, useState } from 'react';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CAN_PREVIEW } from '@/config/review';
import { ActionButton } from '@/components/ActionButton';
import { LockedContent } from '@/components/LockedContent';
import { AppGraphic } from '@/components/AppGraphic';
import { MainNavigation } from '@/features/main/MainTabBar';
import { HomeScreen } from './HomeScreen';
import { homePreviewData } from './previewData';
import type { PreparationState, PreparationStep } from './preparation';
const states: Record<string, PreparationState> = {
  done: {
    introduction: 'not-started',
    completed: ['introduction', 'student', 'curriculum', 'tutoring'],
  },
  initial: { introduction: 'not-started', completed: [], activeStep: 'introduction' },
  saved: { introduction: 'saved', completed: ['introduction'], activeStep: 'introduction' },
  pending: { introduction: 'pending', completed: ['introduction'], activeStep: 'introduction' },
  approved: {
    introduction: 'approved',
    completed: ['introduction'],
    activeStep: 'student',
    studentDescription: '학생 문의가 오면 · 이용권 10월 10일까지',
  },
  step2: {
    introduction: 'not-started',
    completed: ['introduction', 'student'],
    activeStep: 'student',
    studentDescription: '학생 문의가 오면 · 이용권 10월 10일까지',
  },
  step3: {
    introduction: 'not-started',
    completed: ['introduction', 'student', 'curriculum'],
    activeStep: 'tutoring',
    studentDescription: '학생 문의가 오면 · 이용권 10월 10일까지',
  },
};
export function PreparationPreview() {
  const { state: key = 'initial', controls } = useLocalSearchParams<{
    state?: string;
    controls?: string;
  }>();
  const router = useRouter();
  const value = states[key] ?? states.initial;
  const [dialog, setDialog] = useState<PreparationStep | 'profile' | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const insets = useSafeAreaInsets();
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  function notify(message: string) {
    setToast(message);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 3500);
  }
  if (!CAN_PREVIEW) return <Redirect href="/home" />;
  const introduction = dialog === 'introduction';
  const label = introduction
    ? '소개서 진단'
    : dialog === 'student'
      ? '학생 정보 넣기'
      : dialog === 'curriculum'
        ? '커리큘럼 받기'
        : dialog === 'profile'
          ? '프로필'
          : '과외 만들기';
  return (
    <View style={s.page}>
      <View style={s.phone}>
        <Text style={s.preview}>준비중 홈 미리보기 · 실제 진단·결제·저장이 아닙니다</Text>
        {controls === '1' && (
          <ScrollView horizontal style={{ flexGrow: 0 }} contentContainerStyle={s.controls}>
            {Object.keys(states).map((state) => (
              <Pressable
                key={state}
                role="link"
                onPress={() => {
                  router.replace({
                    pathname: '/dev/preparation-home',
                    params: { state, controls: '1' },
                  });
                }}
              >
                <Text>{state}</Text>
              </Pressable>
            ))}
          </ScrollView>
        )}
        <HomeScreen
          data={
            key === 'done'
              ? {
                  ...homePreviewData,
                  dateLabel: '9월 10일 목요일',
                  lessons: [],
                }
              : { teacherLabel: '한서윤 선생님 · 영어', dateLabel: '', lessons: [], tasks: [] }
          }
          firstTutoring={key !== 'done'}
          completion={
            key === 'done'
              ? {
                  firstLesson: {
                    studentName: '윤서아',
                    description: '고1 영어',
                    dateLabel: '9월 14일 (월) 18:00',
                    cycleLabel: '8회차마다 정산',
                    invited: true,
                  },
                }
              : undefined
          }
          onHidePreparation={() => router.replace('/dev/preparation-home?state=initial')}
          preparation={value}
          onPreparationStep={(step) => {
            if (
              step === 'introduction' &&
              (value.introduction === 'saved' || value.introduction === 'pending')
            ) {
              router.push({
                pathname: '/dev/introduction-diagnosis',
                params: { payment: value.introduction === 'pending' ? 'pending' : 'unpaid' },
              });
            } else setDialog(step);
          }}
          onProfile={() => setDialog('profile')}
          onStudents={() => {}}
          onRecord={() => {}}
          onTask={() => {}}
          onInstallInfo={() => {}}
        />
        {toast && (
          <View pointerEvents="none" style={s.toast}>
            <Text role="status" style={s.toastText}>
              {toast}
            </Text>
          </View>
        )}
        <MainNavigation
          preparationLocked={key !== 'done'}
          bottomInset={insets.bottom}
          onSelect={() => {}}
          onLockedPress={() => notify('첫 과외를 만들면 열려요 · 홈의 네 단계를 따라가 보세요')}
        />
        <Modal
          visible={dialog !== null}
          transparent
          animationType="fade"
          onRequestClose={() => setDialog(null)}
        >
          <View style={s.overlay}>
            <View style={s.dialog}>
              <ScrollView contentContainerStyle={{ padding: 24, gap: 16 }}>
                <Text role="heading" style={s.title}>
                  {label}
                </Text>
                {introduction ? (
                  <>
                    <AppGraphic
                      name={value.introduction === 'approved' ? 'check' : 'finished'}
                      size={72}
                    />
                    <Text style={s.body}>
                      {value.introduction === 'approved'
                        ? '승인 후에는 소개서 전문을 확인하는 화면으로 연결됩니다.'
                        : value.introduction === 'pending'
                          ? '입금 확인 중이에요. 서버 승인 후 소개서 전문이 열려요.'
                          : value.introduction === 'saved'
                            ? '진단 결과를 저장한 상태의 미리보기예요.'
                            : '소개서 진단 시작 화면의 연결을 준비 중이에요.'}
                    </Text>
                    {value.introduction !== 'approved' && (
                      <>
                        <Text style={s.body}>선생님 소개</Text>
                        <LockedContent>
                          <Text>
                            소개서 전문은 승인 후에만 제공됩니다. 이 영역은 잠금 스타일
                            확인용입니다.
                          </Text>
                        </LockedContent>
                      </>
                    )}
                  </>
                ) : (
                  <Text style={s.body}>
                    이 미리보기에서는 {label} 화면으로 이동하거나 데이터를 저장하지 않아요. 준비
                    단계별 연결 지점만 확인할 수 있어요.
                  </Text>
                )}
                <ActionButton label="확인" onPress={() => setDialog(null)} />
              </ScrollView>
            </View>
          </View>
        </Modal>
      </View>
    </View>
  );
}
const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F3F4F7', alignItems: 'center' },
  phone: { flex: 1, width: '100%', maxWidth: 390, backgroundColor: '#FFF' },
  preview: {
    fontSize: 10,
    lineHeight: 18,
    textAlign: 'center',
    backgroundColor: '#FFF8E9',
    color: '#575A67',
  },
  controls: { gap: 16, padding: 12 },
  toast: { position: 'absolute', bottom: 100, left: 20, right: 20, alignItems: 'center' },
  toastText: {
    color: '#FFF',
    backgroundColor: '#575A67',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 24,
    fontSize: 11,
    lineHeight: 16,
  },
  overlay: {
    flex: 1,
    backgroundColor: '#0006',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  dialog: {
    width: '100%',
    maxWidth: 342,
    maxHeight: '85%',
    backgroundColor: '#FFF',
    borderRadius: 12,
  },
  title: { fontSize: 18, lineHeight: 26, fontWeight: '700', color: '#0F1117' },
  body: { fontSize: 14, lineHeight: 22, color: '#383B46' },
});

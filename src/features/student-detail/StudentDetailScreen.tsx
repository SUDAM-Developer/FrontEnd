import { useCallback, useState } from 'react';
import type { ReactNode } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  getStudentDetail,
  saveSharingSettings,
  changeTuition,
  endTutoring,
} from '@/apis/studentDetail';
import { useApiResource, apiMessage } from '@/hooks/useApiResource';
import { ApiState } from '@/components/ApiState';
import { ActionButton } from '@/components/ActionButton';
import { useSubmission } from '@/features/session-record/useSubmission';
import { useKakaoShare } from '@/features/sharing/useKakaoShare';
import { publicStyles as s } from '@/features/parent-links/PublicSections';
import { frequencies, receiveLabels, endSummary, tuitionValue } from './model';
import type { StudentDetail, SharingSettings } from './model';
const won = (n: number) => n.toLocaleString('ko-KR') + '원';
const dateLabel = (v: string | null) => (v ? v.replace('T', ' ').slice(0, 16) : '미정');
function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={s.card}>
      <Text role="heading" style={s.heading}>
        {title}
      </Text>
      {children}
    </View>
  );
}
export default function StudentDetailScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const value = typeof id === 'string' ? id : '';
  const { state, retry } = useApiResource(
    useCallback((signal) => getStudentDetail(value, signal), [value]),
  );
  if (state.status !== 'ready')
    return (
      <ApiState
        message={state.status === 'error' ? state.message : undefined}
        onRetry={state.status === 'error' ? retry : undefined}
      />
    );
  return <Detail key={`${value}:${state.data.status}`} data={state.data} onRefresh={retry} />;
}
function Detail({ data: d, onRefresh }: { data: StudentDetail; onRefresh: () => void }) {
  const router = useRouter(),
    submission = useSubmission(),
    sharing = useKakaoShare();
  const [settings, setSettings] = useState<SharingSettings>({ ...d.settings });
  const [savedSettings, setSavedSettings] = useState<SharingSettings>({ ...d.settings });
  const [tuition, setTuition] = useState('');
  const scheduled = d.scheduledPolicy;
  const [notice, setNotice] = useState('');
  const [endOpen, setEndOpen] = useState(false);
  const [createFinalReport, setCreateFinalReport] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const active = d.status === 'ACTIVE',
    busy = submission.pending,
    blocked = busy || uncertain;
  const dirty = JSON.stringify(settings) !== JSON.stringify(savedSettings);
  function run<T>(task: (signal: AbortSignal) => Promise<T>, success: (value: T) => void) {
    setNotice('');
    void submission.run(async (signal) => {
      try {
        return await task(signal);
      } catch (e) {
        if (!signal.aborted) {
          setNotice(apiMessage(e));
          setUncertain(true);
        }
        throw e;
      }
    }, success);
  }
  const unitLabels = {
    UNIT: '단원',
    SECTION: '절',
    CHAPTER: '장',
    PAGE: '쪽',
    ROUND: '회',
    CUSTOM: '',
  };
  return (
    <SafeAreaView style={s.safe}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>
        <ActionButton
          label="학생 목록으로"
          variant="secondary"
          disabled={busy}
          onPress={() => router.replace('/students')}
        />
        <Text role="heading" style={s.title}>
          {d.student.name}
        </Text>
        <Text style={s.text}>
          {d.student.gradeLabel} · {d.student.subjectName} · {active ? '수업 중' : '수업 종료'}
        </Text>
        {!active && <Text style={s.note}>종료 시각: {dateLabel(d.endedAt)}</Text>}
        <Text style={s.text}>
          {d.cycle.cycleNo}번째 사이클 · 인정 {d.cycle.recognizedCount}/
          {d.cycle.settlementSessionCount}회
        </Text>
        {notice && (
          <Text role={submission.error ? 'alert' : 'status'} style={s.note}>
            {notice}
          </Text>
        )}
        {uncertain && (
          <Text style={s.text}>
            응답을 확인하지 못했어요. 다시 저장하기 전에 최신 상태를 불러와 주세요. 작성한 값은 이
            화면에서 유지됩니다.
          </Text>
        )}
        <ActionButton
          label="학생 상세 다시 불러오기"
          variant="secondary"
          disabled={busy}
          onPress={onRefresh}
        />
        <Card title="정산 조건">
          <Text style={s.text}>
            {d.currentPolicy.settlementSessionCount}회마다 ·{' '}
            {d.currentPolicy.paymentTiming === 'PREPAID' ? '선불' : '후불'} ·{' '}
            {won(d.currentPolicy.tuitionFee)}
          </Text>
          <Text style={s.text}>
            회당 {won(d.currentPolicy.unitPrice)} · 당일 휴강{' '}
            {d.currentPolicy.sameDayCancelRecognized ? '인정' : '미인정'}
          </Text>
          <Text style={s.text}>
            {d.currentPolicy.account.bankName} {d.currentPolicy.account.accountNumber}{' '}
            {d.currentPolicy.account.accountHolder}
          </Text>
          {scheduled && (
            <Text style={s.note}>
              {scheduled.effectiveCycleNo}번째 사이클부터 {won(scheduled.tuitionFee)} 적용 예정 ·
              시작 예상일 {dateLabel(scheduled.effectiveFromDate)}
            </Text>
          )}
          {active && (
            <>
              <Text style={s.text}>
                수업료 변경은 다음 사이클부터 적용돼요. 이미 예정된 수업료가 있으면 새 금액으로
                바뀝니다.
              </Text>
              <TextInput
                accessibilityLabel="다음 사이클 수업료"
                value={tuition}
                editable={!blocked}
                onChangeText={setTuition}
                keyboardType="number-pad"
                maxLength={8}
                placeholder="10,000원~10,000,000원"
                style={[
                  s.text,
                  { padding: 12, borderWidth: 1, borderColor: '#D7DBE2', borderRadius: 8 },
                ]}
              />
              <ActionButton
                label="다음 사이클 수업료 저장"
                disabled={blocked || !validTuition(tuition)}
                loading={busy}
                onPress={() =>
                  run((signal) => changeTuition(String(d.tutoringId), tuition, signal), onRefresh)
                }
              />
            </>
          )}
        </Card>
        {d.policyHistory.length > 1 && (
          <Card title="정산 조건 변경 이력">
            {d.policyHistory.map((p) => (
              <Text key={p.policyId} style={s.text}>
                {p.effectiveCycleNo}번째 사이클 · {dateLabel(p.effectiveFromDate)} ·{' '}
                {p.settlementSessionCount}회 · {p.paymentTiming === 'PREPAID' ? '선불' : '후불'} ·{' '}
                {won(p.tuitionFee)}
                {p.scheduled ? ' 적용 예정' : ''}
              </Text>
            ))}
          </Card>
        )}
        <Card title="교재">
          {!d.textbooks.length ? (
            <Text style={s.text}>등록된 교재가 없어요.</Text>
          ) : (
            d.textbooks.map((t) => (
              <Text key={t.textbookId} style={s.text}>
                {t.name} · {t.lastPosition}
                {t.progressUnit === 'CUSTOM' ? t.customUnitLabel : unitLabels[t.progressUnit]}
                {t.ended ? ' · 종료' : ''}
              </Text>
            ))
          )}
        </Card>
        <Card title="커리큘럼">
          <Text style={s.text}>
            {d.curriculum === null
              ? '현재 조회되는 커리큘럼이 없어요. 커리큘럼 생성·수정은 연결 준비 중입니다.'
              : '현재 커리큘럼 내용을 표시할 수 없어요. 다시 불러와 주세요.'}
          </Text>
          <ActionButton
            label="커리큘럼 이용권 보기"
            variant="secondary"
            disabled={busy}
            onPress={() => router.push('/curriculum')}
          />
        </Card>
        <Card title="공유 설정">
          <Text style={s.heading}>학부모 근황 공유</Text>
          {(Object.keys(frequencies) as (keyof typeof frequencies)[]).map((f) => (
            <ActionButton
              key={f}
              label={`${frequencies[f]}${settings.parentUpdateFrequency === f ? ' · 선택됨' : ''}`}
              variant={settings.parentUpdateFrequency === f ? 'primary' : 'secondary'}
              disabled={!active || blocked}
              onPress={() => setSettings((v) => ({ ...v, parentUpdateFrequency: f }))}
            />
          ))}
          <ActionButton
            label={`숙제 알림 ${settings.homeworkNotifyEnabled ? '켜짐' : '꺼짐'}`}
            variant="secondary"
            disabled={!active || blocked}
            onPress={() =>
              setSettings((v) => ({ ...v, homeworkNotifyEnabled: !v.homeworkNotifyEnabled }))
            }
          />
          <ActionButton
            label={`미입금 알림 ${settings.unpaidReminderEnabled ? '켜짐' : '꺼짐'}`}
            variant="secondary"
            disabled={!active || blocked}
            onPress={() =>
              setSettings((v) => ({ ...v, unpaidReminderEnabled: !v.unpaidReminderEnabled }))
            }
          />
          <Text style={s.text}>
            숙제 알림은 운영 유형 분류에 영향을 주지 않아요. 저장한 설정과 수신자의 동의 상태는
            별개예요.
          </Text>
          {active && (
            <ActionButton
              label="공유 설정 저장"
              disabled={blocked || !dirty}
              loading={busy}
              onPress={() =>
                run(
                  (signal) => saveSharingSettings(String(d.tutoringId), settings, signal),
                  (result) => {
                    setSettings(result);
                    setSavedSettings(result);
                    setNotice('공유 설정을 저장했어요.');
                  },
                )
              }
            />
          )}
        </Card>
        <Card title="받는 사람">
          {!d.receivers.length && <Text style={s.text}>등록된 수신자가 없어요.</Text>}
          {d.receivers.map((r) => (
            <Text key={r.participantId} style={s.text}>
              {r.role === 'PARENT'
                ? ({ MOTHER: '어머니', FATHER: '아버지', GUARDIAN: '보호자' }[r.label] ?? '학부모')
                : '학생'}{' '}
              · {receiveLabels[r.receiveStatus] ?? '수신 상태 확인 필요'}
            </Text>
          ))}
          {active && d.receivers.some((r) => r.role === 'PARENT') && (
            <ActionButton
              label="학부모 초대 다시 보내기"
              variant="secondary"
              disabled={busy}
              onPress={() =>
                void sharing
                  .share({ kind: 'INVITE_RESEND', tutoringId: d.tutoringId })
                  .catch(() => {})
              }
            />
          )}
        </Card>
        <Card title="수업 일정">
          {d.schedules.map((v) => (
            <Text key={v.scheduleId} style={s.text}>
              {['월', '화', '수', '목', '금', '토', '일'][v.dayOfWeek - 1]} {v.startTime}~
              {v.endTime}
            </Text>
          ))}
          {!d.schedules.length && <Text style={s.text}>반복 일정이 없어요.</Text>}
          {d.upcoming?.nextLesson && (
            <Text style={s.note}>
              다음 수업: {d.upcoming.nextLesson.date} {d.upcoming.nextLesson.startTime}~
              {d.upcoming.nextLesson.endTime}
              {d.upcoming.nextLesson.timeChanged ? ' · 시간 변경됨' : ''}
            </Text>
          )}
          {d.upcoming?.makeup && (
            <Text style={s.note}>
              보강:{' '}
              {(
                {
                  SENT: '답변 대기',
                  OTHER_DATE_REQUESTED: '다른 날짜 요청',
                  SELECTED: '날짜 확정',
                } as Record<string, string>
              )[d.upcoming.makeup.status] ?? '상태 확인 필요'}
              {d.upcoming.makeup.selectedDate
                ? ` · ${d.upcoming.makeup.selectedDate} ${d.upcoming.makeup.selectedStartTime ?? ''}`
                : ''}
            </Text>
          )}
          <ActionButton
            label="일정 화면 보기"
            disabled={busy}
            variant="secondary"
            onPress={() => router.push('/schedule')}
          />
        </Card>
        {active && d.endPreview && (
          <Card title="수업 종료">
            {!endOpen ? (
              <ActionButton
                label="수업 종료 안내 보기"
                variant="secondary"
                disabled={blocked}
                onPress={() => setEndOpen(true)}
              />
            ) : (
              <>
                <Text style={s.text}>{endSummary(d.endPreview)}</Text>
                <Text style={s.note}>
                  종료 후에는 수업 기록과 설정을 변경할 수 없어요. 아래 버튼으로 확정하기 전에는
                  종료되지 않습니다.
                </Text>
                {d.endPreview.recognizedCount > 0 && (
                  <ActionButton
                    label={`마지막 정산 리포트 ${createFinalReport ? '생성함' : '생성 안 함'}`}
                    variant="secondary"
                    disabled={blocked}
                    onPress={() => setCreateFinalReport((v) => !v)}
                  />
                )}
                <ActionButton
                  label="수업 종료 확정"
                  variant="danger"
                  disabled={blocked}
                  loading={busy}
                  onPress={() =>
                    run(
                      (signal) => endTutoring(String(d.tutoringId), createFinalReport, signal),
                      onRefresh,
                    )
                  }
                />
                <ActionButton
                  label="종료 취소"
                  variant="secondary"
                  disabled={busy}
                  onPress={() => setEndOpen(false)}
                />
              </>
            )}
          </Card>
        )}
      </ScrollView>
      {sharing.dialog}
    </SafeAreaView>
  );
}
function validTuition(v: string) {
  try {
    tuitionValue(v);
    return true;
  } catch {
    return false;
  }
}

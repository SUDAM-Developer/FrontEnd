import { EndTutoringSheet } from './EndTutoringSheet';
import { Children, Fragment, isValidElement, useCallback, useState } from 'react';
import type { ReactNode } from 'react';
import { Image } from 'expo-image';
import arrowBackImage from '../../../assets/images/arrow_back.svg';
import arrowRightImage from '../../../assets/images/arrow_right_16.svg';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomDim } from '@/components/BottomDim';
import {
  getStudentDetail,
  saveSharingSettings,
  revokeParticipantLink,
  reissueParticipantLink,
} from '@/apis/studentDetail';
import { useApiResource, apiMessage } from '@/hooks/useApiResource';
import { ApiState } from '@/components/ApiState';
import { ActionButton } from '@/components/ActionButton';
import { useSubmission } from '@/features/session-record/useSubmission';
import { useKakaoShare } from '@/features/sharing/useKakaoShare';
import { dateLabel as lessonDay } from '@/features/schedule/dates';
import { detailStyles as s } from './styles';
import { gap } from '@/styles/measurement';
import { ToggleSwitch } from '@/components/ToggleSwitch';
import { Chip } from '@/components/Chip';
import { frequencies, receiveLabels, unitLabels, newStudentInvite } from './model';
import { TuitionChangeSheet } from './TuitionChangeSheet';
import { StudentPhoneSheet } from './StudentPhoneSheet';
import { SettingsDialog } from '@/features/settings/SettingsDialog';
import { Toast } from '@/components/Toast';
import type { StudentDetail, SharingSettings } from './model';
const won = (n: number) => n.toLocaleString('ko-KR') + '원';
const dateLabel = (v: string | null) => (v ? v.replace('T', ' ').slice(0, 16) : '미정');
function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={s.section}>
      <Text role="heading" style={s.heading}>
        {title}
      </Text>
      <View style={s.card}>
        {rows(children).map((row, index) => (
          <Fragment key={index}>
            {index > 0 && <View style={s.line} />}
            {row}
          </Fragment>
        ))}
      </View>
    </View>
  );
}
/** 조건부 묶음까지 펼쳐, 보이는 줄 사이에만 구분선을 넣습니다. */
function rows(children: ReactNode): ReactNode[] {
  return Children.toArray(children).flatMap((child) =>
    isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment
      ? rows(child.props.children)
      : [child],
  );
}
export default function StudentDetailScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [endToast, setEndToast] = useState('');
  const hideEndToast = useCallback(() => setEndToast(''), []);
  const value = typeof id === 'string' ? id : '';
  const { state, retry } = useApiResource(
    useCallback((signal) => getStudentDetail(value, signal), [value]),
  );
  return (
    <>
      {state.status !== 'ready' ? (
        <ApiState
          message={state.status === 'error' ? state.message : undefined}
          onRetry={state.status === 'error' ? retry : undefined}
        />
      ) : (
        <Detail
          key={`${value}:${state.data.status}`}
          data={state.data}
          endToast={endToast}
          onHideEndToast={hideEndToast}
          onRefresh={retry}
          onEnded={(message) => {
            setEndToast(message);
            retry();
          }}
        />
      )}
      {/* 종료 뒤 다시 불러오는 동안에도 안내가 보이게 합니다. */}
      {state.status !== 'ready' && endToast && (
        <Toast tone="dark" message={endToast} onHide={hideEndToast} />
      )}
    </>
  );
}
function Detail({
  data: d,
  endToast,
  onHideEndToast,
  onRefresh,
  onEnded,
}: {
  data: StudentDetail;
  endToast: string;
  onHideEndToast: () => void;
  onRefresh: () => void;
  onEnded: (message: string) => void;
}) {
  const router = useRouter(),
    submission = useSubmission(),
    sharing = useKakaoShare();
  const [settings, setSettings] = useState<SharingSettings>({ ...d.settings });
  const [tuitionOpen, setTuitionOpen] = useState(false);
  const [revokeTarget, setRevokeTarget] = useState<number | null>(null);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [receivers, setReceivers] = useState(d.receivers);
  const [scheduled, setScheduled] = useState(d.scheduledPolicy);
  const [tuitionToast, setTuitionToast] = useState(false);
  const hideTuitionToast = useCallback(() => setTuitionToast(false), []);
  const [notice, setNotice] = useState('');
  const [endOpen, setEndOpen] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const active = d.status === 'ACTIVE',
    busy = submission.pending,
    blocked = busy || uncertain;
  const [settingsToast, setSettingsToast] = useState('');
  const hideSettingsToast = useCallback(() => setSettingsToast(''), []);
  function updateSettings(patch: Partial<SharingSettings>, message: string) {
    if (blocked || !active) return;
    run(
      (signal) => saveSharingSettings(String(d.tutoringId), { ...settings, ...patch }, signal),
      (result) => {
        setSettings(result);
        setSettingsToast(message);
      },
    );
  }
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
  const scheduleSummary = d.schedules
    .map(
      (v) =>
        `${['월', '화', '수', '목', '금', '토', '일'][v.dayOfWeek - 1]} ${v.startTime.slice(0, 5)}–${v.endTime.slice(0, 5)}`,
    )
    .join(' · ');
  // 초대하기 전인 학생에게는 알림을 보낼 수 없어 스위치 대신 상태를 보여 줍니다.
  const studentInvited = receivers.some(
    (r) =>
      r.role === 'STUDENT' &&
      !['NOT_INVITED', 'LINK_REVOKED', 'GUARDIAN_CONSENT_PENDING'].includes(r.receiveStatus),
  );
  const acceptedParent = receivers.some(
    (r) => r.role === 'PARENT' && ['LINK', 'APP'].includes(r.receiveStatus),
  );
  const history = [
    ...d.policyHistory.filter((p) => !scheduled || p.policyId !== scheduled.policyId),
  ];
  if (scheduled)
    history.push({
      ...scheduled,
      settlementSessionCount: d.currentPolicy.settlementSessionCount,
      paymentTiming: d.currentPolicy.paymentTiming,
      scheduled: true,
    });
  return (
    <SafeAreaView style={s.safe}>
      <View style={s.phone}>
        <View style={s.header}>
          <Pressable
            role="button"
            accessibilityLabel="학생 목록으로"
            disabled={busy}
            onPress={() => router.replace('/students')}
            style={s.back}
          >
            <Image source={arrowBackImage} style={s.backIcon} accessible={false} />
          </Pressable>
          <Text role="heading" style={s.title}>
            {d.student.name}
          </Text>
          <View style={s.backIcon} />
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>
          <View style={s.summary}>
            <Text style={s.summaryText}>
              {d.student.gradeLabel} · {d.student.subjectName}
              {scheduleSummary ? ` · ${scheduleSummary}` : ''}
            </Text>
          </View>
          {!active && <Text style={s.note}>종료 시각: {dateLabel(d.endedAt)}</Text>}
          <View style={s.divider} />
          {notice && (
            <Text role={submission.error ? 'alert' : 'status'} style={s.note}>
              {notice}
            </Text>
          )}
          {uncertain && (
            <View style={s.warning}>
              <Text style={s.note}>
                저장 결과를 확인하지 못했어요. 최신 상태를 불러온 뒤 확인해 주세요.
              </Text>
              <ActionButton label="학생 상세 다시 불러오기" onPress={onRefresh} />
            </View>
          )}
          <Card title="정산 조건">
            <Row
              label="정산 단위"
              value={`${d.currentPolicy.settlementSessionCount}회차 · ${d.currentPolicy.paymentTiming === 'PREPAID' ? '선불' : '후불'}`}
            />
            <Row
              label="수업료"
              value={`${won(d.currentPolicy.tuitionFee)} · 회당 ${won(d.currentPolicy.unitPrice)}`}
            />
            <Row
              label="학생 당일 취소"
              value={d.currentPolicy.sameDayCancelRecognized ? '인정함' : '인정 안 함'}
            />
            <Row
              label="입금 계좌"
              value={`${d.currentPolicy.account.bankName} ${d.currentPolicy.account.accountNumber} ${d.currentPolicy.account.accountHolder}`}
            />
            {active && (
              <LinkRow
                label="정산 조건 바꾸기"
                accessibilityLabel="수업료 변경하기"
                disabled={blocked}
                onPress={() => setTuitionOpen(true)}
              />
            )}
          </Card>
          <Card title="변경 이력">
            {history.length ? (
              history.map((p) => (
                <Row
                  key={p.policyId}
                  label={`${p.effectiveFromDate ? `${Number(p.effectiveFromDate.slice(5, 7))}월 ${Number(p.effectiveFromDate.slice(8, 10))}일${p.effectiveCycleNo === 1 ? ' 첫' : ''}` : `${p.effectiveCycleNo}번째`} 사이클부터`}
                  value={
                    p.scheduled
                      ? `${won(p.tuitionFee)} 적용 예정`
                      : `${p.settlementSessionCount}회차 · ${p.paymentTiming === 'PREPAID' ? '선불' : '후불'} · ${won(p.tuitionFee)}`
                  }
                  accent={p.scheduled}
                />
              ))
            ) : (
              <Text style={s.empty}>조회된 변경 이력이 없어요.</Text>
            )}
          </Card>
          <Card title="교재">
            {d.textbooks.length ? (
              d.textbooks.map((t) => (
                <Row
                  key={t.textbookId}
                  label={t.name}
                  value={`지난 ${t.lastPosition}${t.progressUnit === 'CUSTOM' ? (t.customUnitLabel ?? '') : unitLabels[t.progressUnit]}${t.ended ? ' · 종료' : ''}`}
                />
              ))
            ) : (
              <Text style={s.empty}>등록된 교재가 없어요.</Text>
            )}
          </Card>
          <Card title="커리큘럼">
            {d.curriculum ? (
              <>
                <Row label="목표" value={d.curriculum.goalLine} />
                <Row
                  label="기간"
                  value={`${d.curriculum.periodLabel} · ${d.curriculum.frequencyLabel}`}
                />
                <LinkRow
                  label={
                    d.curriculum.linked === false ? '커리큘럼 확인하고 연결하기' : '커리큘럼 보기'
                  }
                  disabled={busy}
                  onPress={() => router.push(`/curriculum/${d.curriculum!.curriculumId}`)}
                />
              </>
            ) : d.curriculumDraft ? (
              <>
                <Text style={s.empty}>준비 중인 커리큘럼이 있어요.</Text>
                <LinkRow
                  label="커리큘럼 준비 이어가기"
                  disabled={busy || d.status !== 'ACTIVE'}
                  onPress={() =>
                    router.push(
                      `/curriculum/consult/${d.curriculumDraft!.consultStudentId}?showCurriculum=true`,
                    )
                  }
                />
              </>
            ) : (
              <>
                <Text style={s.empty}>현재 조회되는 커리큘럼이 없어요.</Text>
                <LinkRow
                  label="학생 정보로 커리큘럼 받기"
                  disabled={busy || d.status !== 'ACTIVE'}
                  onPress={() => router.push(`/curriculum/input?tutoringId=${d.tutoringId}`)}
                />
              </>
            )}
          </Card>
          <Card title="공유 설정">
            <View style={s.chipGroup}>
              <Text style={s.label}>학부모님께 근황 보내기</Text>
              <View style={s.chips}>
                {(Object.keys(frequencies) as (keyof typeof frequencies)[]).map((f) => (
                  <View key={f} style={s.chipSlot}>
                    <Chip
                      fill
                      muted
                      role="radio"
                      label={frequencies[f]}
                      selected={settings.parentUpdateFrequency === f}
                      disabled={!active || blocked}
                      onPress={() =>
                        updateSettings({ parentUpdateFrequency: f }, '근황 공유 설정을 저장했어요.')
                      }
                    />
                  </View>
                ))}
              </View>
            </View>
            {studentInvited ? (
              <View style={s.row}>
                <Text style={s.label}>학생 숙제 알림</Text>
                <View style={s.toggle}>
                  <ToggleSwitch
                    accessibilityLabel="학생 숙제 알림"
                    value={settings.homeworkNotifyEnabled}
                    disabled={!active || blocked}
                    onValueChange={(value) =>
                      updateSettings(
                        { homeworkNotifyEnabled: value },
                        value ? '학생에게 숙제 알림을 보내요' : '학생 숙제 알림을 껐어요',
                      )
                    }
                  />
                </View>
              </View>
            ) : (
              <Row label="학생 숙제 알림" value="학생 초대 전" />
            )}
            <View style={s.settingGroup}>
              <View style={s.row}>
                <Text style={s.label}>미입금 알림</Text>
                <View style={s.toggle}>
                  <ToggleSwitch
                    accessibilityLabel="미입금 알림"
                    value={settings.unpaidReminderEnabled}
                    disabled={!active || blocked}
                    onValueChange={(value) =>
                      updateSettings(
                        { unpaidReminderEnabled: value },
                        value
                          ? '입금이 안 되면 수업 전날 선생님께 알려드려요'
                          : '미입금 알림을 껐어요',
                      )
                    }
                  />
                </View>
              </View>
              <Text style={s.helper}>전날 9시, 선생님께 알림을 보내드려요</Text>
            </View>
          </Card>
          <Card title="받는 사람">
            {receivers.map((r) => (
              <Fragment key={r.participantId}>
                <View style={s.row}>
                  <Text style={s.label}>
                    {r.role === 'PARENT'
                      ? `학부모 (${{ MOTHER: '어머님', FATHER: '아버님', GUARDIAN: '보호자님' }[r.label] ?? '보호자님'})`
                      : '학생'}
                  </Text>
                  {r.role === 'STUDENT' && active ? (
                    <View style={s.receiverEnd}>
                      <RecipientStatus status={r.receiveStatus} />
                      <PhoneButton
                        label={r.receiveStatus === 'NOT_INVITED' ? '번호 추가' : '번호 수정'}
                        disabled={blocked}
                        onPress={() => setPhoneOpen(true)}
                      />
                    </View>
                  ) : (
                    <RecipientStatus status={r.receiveStatus} />
                  )}
                </View>
                {r.receiveStatus === 'LINK_REVOKED' && active && (
                  <LinkRow
                    label={`${r.role === 'STUDENT' ? '학생' : '학부모'} 링크 다시 발급`}
                    disabled={blocked}
                    onPress={() => {
                      if (blocked) return;
                      run(
                        async (signal) => {
                          await reissueParticipantLink(
                            String(d.tutoringId),
                            r.participantId,
                            signal,
                          );
                          return getStudentDetail(String(d.tutoringId), signal);
                        },
                        (latest) => {
                          setReceivers(latest.receivers);
                          setSettingsToast(
                            '새 링크를 발급했어요. 초대 링크 다시 보내기로 공유해 주세요.',
                          );
                        },
                      );
                    }}
                  />
                )}
                {r.receiveStatus !== 'LINK_REVOKED' && (
                  <LinkRow
                    label={`${r.role === 'STUDENT' ? '학생' : '학부모'} 링크 끄기`}
                    disabled={blocked}
                    onPress={() => setRevokeTarget(r.participantId)}
                  />
                )}
              </Fragment>
            ))}
            {/* 번호가 없는 학생은 서버가 받는 사람에 넣지 않아 여기서 그립니다. */}
            {active && !receivers.some((r) => r.role === 'STUDENT') && (
              <View style={s.row}>
                <Text style={s.label}>학생</Text>
                <View style={s.receiverEnd}>
                  <RecipientStatus status="NOT_INVITED" />
                  <PhoneButton
                    label="번호 추가"
                    disabled={blocked}
                    onPress={() => setPhoneOpen(true)}
                  />
                </View>
              </View>
            )}
            {!active && !receivers.length && <Text style={s.empty}>등록된 수신자가 없어요.</Text>}
            {active &&
              receivers.some(
                (r) =>
                  r.receiveStatus !== 'LINK_REVOKED' &&
                  (r.role === 'PARENT' ||
                    (r.role === 'STUDENT' && d.student.needsGuardianConsent === false)),
              ) && (
                <LinkRow
                  label="초대 링크 다시 보내기"
                  disabled={busy}
                  onPress={() =>
                    void sharing
                      .share({ kind: 'INVITE_RESEND', tutoringId: d.tutoringId })
                      .catch(() => {})
                  }
                />
              )}
          </Card>
          {active && acceptedParent && (
            <Card title="일정">
              <Row
                label="다음 수업"
                value={
                  d.upcoming?.nextLesson
                    ? `${lessonDay(d.upcoming.nextLesson.date)} ${d.upcoming.nextLesson.startTime.slice(0, 5)}`
                    : '예정된 수업이 없어요'
                }
              />
              {d.upcoming?.makeup && (
                <Row
                  label="보강"
                  value={
                    d.upcoming.makeup.selectedDate
                      ? `${lessonDay(d.upcoming.makeup.selectedDate)} ${d.upcoming.makeup.selectedStartTime?.slice(0, 5) ?? ''}`
                      : '학부모 선택 대기'
                  }
                />
              )}
              <LinkRow
                label="일정 조율"
                value="일정 탭에서"
                tone="default"
                accessibilityLabel="일정 화면 보기"
                disabled={busy}
                onPress={() => router.push('/schedule')}
              />
            </Card>
          )}
          <View style={{ height: 16 }} />
        </ScrollView>
        {/* 토스트는 하단 버튼 바로 위에 쌓아 버튼이나 서로를 가리지 않게 합니다. */}
        <View style={s.toastAnchor}>
          <View style={[s.toasts, active && d.endPreview ? s.toastsAboveButton : null]}>
            {endToast ? (
              <Toast tone="dark" message={endToast} onHide={onHideEndToast} style={s.toastItem} />
            ) : null}
            {tuitionToast && (
              <Toast
                tone="dark"
                message="다음 사이클부터 적용돼요 · 이번 정산은 그대로"
                onHide={hideTuitionToast}
                style={s.toastItem}
              />
            )}
            {settingsToast ? (
              <Toast message={settingsToast} onHide={hideSettingsToast} style={s.toastItem} />
            ) : null}
          </View>
        </View>
        {active && d.endPreview && (
          <View style={s.footer}>
            <BottomDim />
            <ActionButton
              label="수업 종료"
              accessibilityLabel="수업 종료 안내 보기"
              disabled={blocked}
              onPress={() => setEndOpen(true)}
            />
          </View>
        )}
      </View>
      {endOpen && (
        <EndTutoringSheet
          detail={d}
          onClose={() => setEndOpen(false)}
          onReload={() => {
            setEndOpen(false);
            onRefresh();
          }}
          onEnded={onEnded}
        />
      )}
      {revokeTarget !== null && (
        <SettingsDialog
          title="이 사람의 링크를 끌까요?"
          body="기존 링크로 접속할 수 없고 카카오톡 공유 대상에서 제외돼요. 기존 링크는 다시 사용할 수 없고, 새 링크를 발급할 수 있어요."
          onClose={() => {
            setRevokeTarget(null);
            onRefresh();
          }}
          onConfirm={async () => {
            await revokeParticipantLink(
              String(d.tutoringId),
              revokeTarget,
              new AbortController().signal,
            );
            setReceivers((current) =>
              current.map((r) =>
                r.participantId === revokeTarget ? { ...r, receiveStatus: 'LINK_REVOKED' } : r,
              ),
            );
          }}
        />
      )}
      {phoneOpen && (
        <StudentPhoneSheet
          tutoringId={d.tutoringId}
          needsGuardianConsent={d.student.needsGuardianConsent}
          onClose={() => setPhoneOpen(false)}
          onReload={() => {
            setPhoneOpen(false);
            onRefresh();
          }}
          onSaved={(latest, participantId) => {
            const invite = newStudentInvite(receivers, latest, participantId);
            setReceivers(latest.receivers);
            setPhoneOpen(false);
            if (invite) {
              void sharing
                .share({ kind: 'INVITE', sourceId: d.tutoringId, recipients: [invite] })
                .catch(() => {});
            }
          }}
        />
      )}
      {tuitionOpen && (
        <TuitionChangeSheet
          detail={{ ...d, scheduledPolicy: scheduled }}
          onClose={() => setTuitionOpen(false)}
          onReload={() => {
            setTuitionOpen(false);
            onRefresh();
          }}
          onSaved={(policy) => {
            setScheduled(policy);
            setTuitionOpen(false);
            setTuitionToast(true);
          }}
        />
      )}
      {sharing.dialog}
    </SafeAreaView>
  );
}
function Row({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <View style={s.row}>
      <Text style={s.label}>{label}</Text>
      <Text style={[s.value, accent && s.pending]}>{value}</Text>
    </View>
  );
}
function LinkRow({
  label,
  value,
  tone = 'brand',
  accessibilityLabel,
  disabled,
  onPress,
}: {
  label: string;
  /** 화살표 앞에 보여 줄 안내입니다. */
  value?: string;
  /** default는 다른 항목과 같은 색, brand는 파란 동작 줄입니다. */
  tone?: 'brand' | 'default';
  accessibilityLabel?: string;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      role="button"
      accessibilityLabel={accessibilityLabel ?? label}
      disabled={disabled}
      onPress={onPress}
      hitSlop={gap[12]}
      style={[s.row, disabled && s.disabled]}
    >
      <Text style={tone === 'brand' ? s.link : s.label}>{label}</Text>
      <View style={s.linkEnd}>
        {value ? <Text style={s.linkValue}>{value}</Text> : null}
        <Image source={arrowRightImage} style={s.chevron} accessible={false} />
      </View>
    </Pressable>
  );
}
function PhoneButton({
  label,
  disabled,
  onPress,
}: {
  label: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      role="button"
      accessibilityLabel={`학생 ${label}`}
      disabled={disabled}
      onPress={onPress}
      hitSlop={gap[12]}
      style={[s.phoneButton, disabled && s.disabled]}
    >
      <Text style={s.phoneButtonText}>{label}</Text>
    </Pressable>
  );
}
function RecipientStatus({ status }: { status: string }) {
  const linked = ['LINK', 'APP'].includes(status),
    waiting = ['INVITE_PENDING', 'GUARDIAN_CONSENT_PENDING'].includes(status);
  return (
    <View style={[s.badge, linked ? s.badgeLinked : waiting ? s.badgeWaiting : s.badgeIdle]}>
      <Text style={[s.badgeText, linked ? s.linkedText : waiting ? s.waitingText : s.idleText]}>
        {linked
          ? '링크로 보는 중'
          : status === 'INVITE_PENDING'
            ? '초대 수락 대기'
            : status === 'NOT_INVITED'
              ? '초대 안함'
              : (receiveLabels[status] ?? '상태 확인 필요')}
      </Text>
    </View>
  );
}
